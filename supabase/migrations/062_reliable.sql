-- Run after 061. Nothing is lost, sent twice or left half saved:
-- - saving, moving and deleting a post, starting to send it, and connecting accounts are each one step in here: all of
--   it happens or none of it, one at a time per workspace;
-- - a post's send is marked right before the network is asked (post_targets.sending), so a lost answer or a crash is
--   known as "not sure" and is looked up instead of sent again;
-- - rescue_posts finds posts that are late or stuck and puts them right (every 5 minutes, src/lib/rescue.ts);
-- - schema_version tells the deploy that this file has run (.github/workflows/build-images.yml).
-- Errors raised with code P0001 are written for the person: the app shows them as they are.

-- { at, ref, part }: the network was asked at `at`; ref is what it calls the request, part the thread part (0: the post).
alter table public.post_targets add column if not exists sending jsonb;
-- It may be out: the network never answered and can't be asked. Only a person can say (answer_unsure).
alter table public.post_targets add column if not exists unsure boolean not null default false;
alter table public.post_targets add column if not exists rescued int not null default 0;
create index if not exists post_targets_open on public.post_targets (post_id) where status in ('pending', 'publishing');
create index if not exists jobs_publish_target on public.jobs ((payload->>'targetId')) where kind = 'publish' and done_at is null;
create index if not exists jobs_publish_post on public.jobs ((payload->>'postId')) where kind = 'publish' and done_at is null;

-- One change to a workspace's posts (or channels) at a time.
create or replace function public.one_at_a_time(what text, ws uuid) returns void
language sql set search_path = public as $$ select pg_advisory_xact_lock(hashtextextended(what || ':' || ws::text, 0)) $$;

-- Videos have their own line, so a big upload never holds up the rest (claim_publish_jobs).
create or replace function public.post_is_heavy(ids uuid[], part jsonb) returns boolean
language sql stable set search_path = public as $$
  select exists (
    select 1 from public.media m
    where m.mime like 'video/%'
      and (m.id = any(coalesce(ids, '{}')) or m.id::text in (select jsonb_array_elements_text(case when jsonb_typeof(x->'media_ids') = 'array' then x->'media_ids' when jsonb_typeof(x->'mediaIds') = 'array' then x->'mediaIds' else '[]' end) from jsonb_array_elements(coalesce(part, '[]')) x))
  )
$$;

-- Queues a send for each of the post's waiting channels that has none.
create or replace function public.queue_sends(pid uuid) returns int
language plpgsql set search_path = public as $$
declare n int;
begin
  insert into public.jobs (kind, payload, run_after)
  select 'publish', jsonb_build_object('postId', p.id, 'targetId', t.id, 'heavy', public.post_is_heavy(p.media_ids, p.thread)), coalesce(p.publish_at, now())
  from public.posts p join public.post_targets t on t.post_id = p.id
  where p.id = pid and p.status in ('scheduled', 'publishing') and t.status in ('pending', 'publishing')
    and not exists (select 1 from public.jobs j where j.kind = 'publish' and j.done_at is null and j.payload->>'targetId' = t.id::text);
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.cancel_sends(pid uuid) returns void
language sql set search_path = public as $$
  update public.jobs set done_at = now(), locked_at = null, last_error = 'cancelled' where kind = 'publish' and done_at is null and payload->>'postId' = pid::text
$$;

-- A post on its way out right now: a worker holds one of its jobs, or the network was asked and hasn't answered.
create or replace function public.post_is_sending(pid uuid) returns boolean
language sql stable set search_path = public as $$
  select exists (
    select 1 from public.post_targets t join public.jobs j on j.kind = 'publish' and j.done_at is null and j.payload->>'targetId' = t.id::text
    where t.post_id = pid and ((t.status = 'publishing' and j.locked_at > now() - interval '10 minutes') or (t.sending is not null and t.status <> 'published'))
  )
$$;

-- Saves a post with its channels and queues its sends. p: workspace, user, id (null: new), row (the posts columns),
-- targets [{channel_id, text, settings}], retry (only these failed channels), slot (publish_at is a queue slot).
create or replace function public.save_post(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  ws uuid := (p->>'workspace')::uuid;
  pid uuid := (p->>'id')::uuid;
  r public.posts;
  again boolean := coalesce((p->>'retry')::boolean, false);
  picked uuid[] := coalesce((select array_agg((x->>'channel_id')::uuid) from jsonb_array_elements(p->'targets') x), '{}');
  was text;
begin
  perform public.one_at_a_time('posts', ws);
  r := jsonb_populate_record(null::public.posts, p->'row');
  if pid is not null then
    select status into was from public.posts where id = pid and workspace_id = ws for update;
    if not found then raise exception 'Post not found'; end if;
    if not (was in ('draft', 'review', 'scheduled', 'failed') or (again and was = 'partial')) then raise exception 'This post already went out'; end if;
    if public.post_is_sending(pid) then raise exception 'This post is going out right now. Try again in a minute.'; end if;
    -- Approve and Retry pressed twice: the second finds it done.
    if p ? 'expect' and was <> all (array(select jsonb_array_elements_text(p->'expect'))) then raise exception 'This post was already handled'; end if;
    if exists (select 1 from public.post_targets where post_id = pid and unsure and (not again or channel_id = any(picked))) then
      raise exception 'This post may already be out on one of its channels. Look there first, then say so on the post.';
    end if;
  end if;
  if exists (select 1 from unnest(picked) c where not exists (select 1 from public.channels ch where ch.id = c and ch.workspace_id = ws)) then raise exception 'Channel not found'; end if;
  if coalesce((p->>'slot')::boolean, false) and exists (
    select 1 from public.posts where workspace_id = ws and status in ('scheduled', 'publishing') and publish_at = r.publish_at and id is distinct from pid
  ) then raise exception 'slot_taken'; end if;
  if pid is null then
    insert into public.posts (workspace_id, brand_id, text, media_ids, thread, campaign_id, status, publish_at, created_by, submitted_by)
    values (ws, r.brand_id, coalesce(r.text, ''), coalesce(r.media_ids, '{}'), coalesce(r.thread, '[]'), r.campaign_id, r.status, r.publish_at, (p->>'user')::uuid, r.submitted_by)
    returning id into pid;
  else
    perform public.cancel_sends(pid);
    update public.posts set brand_id = r.brand_id, text = coalesce(r.text, ''), media_ids = coalesce(r.media_ids, '{}'), thread = coalesce(r.thread, '[]'), campaign_id = r.campaign_id,
      status = r.status, publish_at = r.publish_at, submitted_by = coalesce(r.submitted_by, submitted_by), updated_at = now()
    where id = pid;
    -- A retry replaces only the failed channels it sends again; saving replaces every channel that didn't go out.
    if again then delete from public.post_targets where post_id = pid and status = 'failed' and channel_id = any(picked);
    else delete from public.post_targets where post_id = pid and status <> 'published';
    end if;
  end if;
  insert into public.post_targets (post_id, workspace_id, channel_id, status, text, settings)
  select pid, ws, (x->>'channel_id')::uuid, 'pending', x->>'text', coalesce(x->'settings', '{}') from jsonb_array_elements(p->'targets') x
  on conflict (post_id, channel_id) do nothing;
  if r.status = 'scheduled' then perform public.queue_sends(pid); end if;
  return pid;
end $$;

-- Moves a post to a new time with its sends. Returns its status.
create or replace function public.move_post(ws uuid, pid uuid, at timestamptz) returns text
language plpgsql security definer set search_path = public as $$
declare was text; then_ text;
begin
  perform public.one_at_a_time('posts', ws);
  select status into was from public.posts where id = pid and workspace_id = ws for update;
  if not found then raise exception 'Post not found'; end if;
  if was not in ('draft', 'review', 'scheduled', 'failed') then raise exception 'This post can''t move'; end if;
  if public.post_is_sending(pid) then raise exception 'This post is going out right now. Try again in a minute.'; end if;
  if exists (select 1 from public.post_targets where post_id = pid and unsure) then
    raise exception 'This post may already be out on one of its channels. Look there first, then say so on the post.';
  end if;
  then_ := case when was in ('draft', 'review') then was else 'scheduled' end;
  perform public.cancel_sends(pid);
  update public.posts set publish_at = at, status = then_, updated_at = now() where id = pid;
  if then_ = 'scheduled' then
    update public.post_targets set status = 'pending', error = null, rescued = 0 where post_id = pid and status = 'failed';
    perform public.queue_sends(pid);
  end if;
  return then_;
end $$;

-- Back to a draft (rejected), with nothing left to send.
create or replace function public.hold_post(ws uuid, pid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform public.one_at_a_time('posts', ws);
  update public.posts set status = 'draft', updated_at = now() where id = pid and workspace_id = ws and status = 'review';
  if not found then return false; end if;
  perform public.cancel_sends(pid);
  return true;
end $$;

create or replace function public.delete_post(ws uuid, pid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform public.one_at_a_time('posts', ws);
  perform 1 from public.posts where id = pid and workspace_id = ws for update;
  if not found then return false; end if;
  if public.post_is_sending(pid) then raise exception 'This post is going out right now. Try again in a minute.'; end if;
  perform public.cancel_sends(pid);
  delete from public.posts where id = pid;
  return true;
end $$;

-- A worker is about to send: true when the post still wants to go out and this job is still the one to do it.
create or replace function public.begin_send(tid uuid, job bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  select p.id into pid from public.post_targets t join public.posts p on p.id = t.post_id where t.id = tid and p.status not in ('draft', 'review', 'deleted') for update of p;
  if pid is null then return false; end if;
  if job is not null and not exists (select 1 from public.jobs where id = job and done_at is null) then return false; end if;
  update public.post_targets set status = 'publishing', error = null where id = tid and status in ('pending', 'publishing');
  if not found then return false; end if;
  update public.posts set status = 'publishing' where id = pid and status = 'scheduled';
  return true;
end $$;

-- A post's status follows its channels: all out, some out, or all failed. A post deleted everywhere stays deleted.
create or replace function public.settle_post(pid uuid) returns text
language plpgsql security definer set search_path = public as $$
declare total int; out_ int; open_ int; then_ text;
begin
  perform 1 from public.posts where id = pid for update;
  select count(*), count(*) filter (where status = 'published'), count(*) filter (where status in ('pending', 'publishing')) into total, out_, open_ from public.post_targets where post_id = pid;
  if total = 0 or open_ > 0 then return null; end if;
  then_ := case when out_ = total then 'published' when out_ > 0 then 'partial' else 'failed' end;
  update public.posts set status = then_, updated_at = now() where id = pid and status not in ('deleted', 'draft', 'review') and status <> then_;
  return then_;
end $$;

-- A person looked: the post is there (it counts as out) or it isn't (it can be sent again).
create or replace function public.answer_unsure(ws uuid, pid uuid, cid uuid, there boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform public.one_at_a_time('posts', ws);
  update public.post_targets t set unsure = false, sending = null,
    status = case when there then 'published' else 'failed' end,
    published_at = case when there then coalesce((t.sending->>'at')::timestamptz, now()) else null end,
    note = case when there then 'You said this went out' else note end,
    error = case when there then null else 'This didn''t go out' end
  where t.post_id = pid and t.workspace_id = ws and t.channel_id = cid and t.unsure;
  if not found then return false; end if;
  perform public.settle_post(pid);
  return true;
end $$;

-- Late and stuck posts. A send with no job left gets one (the job looks up what the network has first), at most twice;
-- after that, or a day late, the channel fails and the person is told. Returns what it changed.
create or replace function public.rescue_posts() returns table (target_id uuid, action text)
language plpgsql security definer set search_path = public as $$
declare t record; n int;
begin
  -- Jobs whose server stopped on their last try: claim_jobs never hands them out again.
  update public.jobs set done_at = now(), locked_at = null, last_error = coalesce(last_error, 'The server stopped on the last try')
  where done_at is null and attempts >= max_attempts and (locked_at is null or locked_at < now() - interval '10 minutes');
  for t in
    select x.id, x.post_id, x.rescued, x.sending, p.publish_at from public.post_targets x join public.posts p on p.id = x.post_id
    where x.status in ('pending', 'publishing') and p.status in ('scheduled', 'publishing')
      and not exists (select 1 from public.jobs j where j.kind = 'publish' and j.done_at is null and j.payload->>'targetId' = x.id::text)
    order by p.publish_at limit 500 for update of p skip locked
  loop
    if t.sending is null and (t.rescued >= 2 or t.publish_at < now() - interval '1 day') then
      update public.post_targets set status = 'failed', error = 'Something on our side stopped this from going out in time. Send it again.' where id = t.id;
      perform public.settle_post(t.post_id);
      target_id := t.id; action := 'failed'; return next;
    elsif t.rescued >= 4 then
      update public.post_targets set status = 'failed', unsure = true, error = 'This may already be out: the network never answered. Look there before sending it again.' where id = t.id;
      perform public.settle_post(t.post_id);
      target_id := t.id; action := 'unsure'; return next;
    else
      update public.post_targets set rescued = rescued + 1 where id = t.id;
      n := public.queue_sends(t.post_id);
      target_id := t.id; action := 'queued'; return next;
    end if;
  end loop;
  -- Every channel has finished but the post still says it's going out.
  for t in
    select p.id from public.posts p where p.status in ('scheduled', 'publishing') and p.publish_at < now() - interval '2 minutes'
      and exists (select 1 from public.post_targets x where x.post_id = p.id)
      and not exists (select 1 from public.post_targets x where x.post_id = p.id and x.status in ('pending', 'publishing')) limit 500
  loop
    perform public.settle_post(t.id);
    target_id := null; action := 'settled'; return next;
  end loop;
end $$;

-- Publish and stats jobs by line: videos in one, everything else in the other.
create or replace function public.claim_publish_jobs(worker text, n int, big boolean) returns setof public.jobs
language sql security definer set search_path = public as $$
  update public.jobs set locked_at = now(), locked_by = worker, attempts = attempts + 1
  where id in (
    select id from public.jobs
    where done_at is null and run_after <= now() and attempts < max_attempts and kind not in ('inbox', 'data_export')
      and coalesce((payload->>'heavy')::boolean, false) = big
      and (locked_at is null or locked_at < now() - interval '10 minutes')
    order by run_after, id
    limit n
    for update skip locked
  )
  returning *
$$;

-- Connects accounts with their sign-ins: all of them, or none when they'd pass the plan's limit (cap; null: no limit).
create or replace function public.save_channels(ws uuid, net text, accounts jsonb, brand uuid, cap int) returns table (id uuid, brand_id uuid, account_id text, name text, was_there boolean)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare a jsonb; have int; fresh int; cid uuid; bid uuid; known boolean;
begin
  perform public.one_at_a_time('channels', ws);
  select count(*) into have from public.channels c where c.workspace_id = ws;
  select count(distinct x->>'account_id') into fresh from jsonb_array_elements(accounts) x
  where not exists (select 1 from public.channels c where c.workspace_id = ws and c.network = net and c.account_id = x->>'account_id');
  if cap is not null and fresh > 0 and have + fresh > cap then
    raise exception 'Your plan allows % channels. Upgrade to add more.', cap;
  end if;
  for a in select * from jsonb_array_elements(accounts) loop
    known := exists (select 1 from public.channels c where c.workspace_id = ws and c.network = net and c.account_id = a->>'account_id');
    insert into public.channels as c (workspace_id, network, account_id, name, username, avatar, status, text_limit, brand_id)
    values (ws, net, a->>'account_id', a->>'name', a->>'username', a->>'avatar', 'active', (a->>'text_limit')::int, brand)
    on conflict (workspace_id, network, account_id) do update set name = excluded.name, username = excluded.username, avatar = excluded.avatar, status = 'active', text_limit = excluded.text_limit, brand_id = coalesce(c.brand_id, excluded.brand_id)
    returning c.id, c.brand_id into cid, bid;
    insert into public.channel_secrets as s (channel_id, access_token, refresh_token, expires_at, extra)
    values (cid, a->>'access_token', a->>'refresh_token', (a->>'expires_at')::timestamptz, coalesce(a->'extra', '{}'))
    on conflict (channel_id) do update set access_token = excluded.access_token, refresh_token = excluded.refresh_token, expires_at = excluded.expires_at, extra = excluded.extra;
    id := cid; brand_id := bid; account_id := a->>'account_id'; name := a->>'name'; was_there := known; return next;
  end loop;
end $$;

-- Sends already under way when this runs: nobody knows how they ended, so they're looked up, not sent again.
update public.post_targets set sending = jsonb_build_object('at', now(), 'ref', null, 'part', 0) where status = 'publishing' and sending is null;

-- The app no longer hides a missing table or column, so this stops here, with its name, when an earlier file never ran.
do $$
declare w text; col text; missing text[] := '{}';
begin
  foreach w in array array[
    'agent_chats:id,workspace_id,user_id,title,created_at,starred,updated_at',
    'agent_messages:id,chat_id,role,content,created_at',
    'ai_cache:key,response,created_at',
    'alerts:id,workspace_id,kind,ref,sent_at',
    'api_keys:id,workspace_id,user_id,name,prefix,hash,created_at,last_used_at,kind,brand_id',
    'app_errors:fingerprint,message,stack,route,machine,count,first_seen,last_seen,emailed_at',
    'audit_events:id,workspace_id,actor_id,actor_kind,actor_label,action,target_type,target_id,target_label,meta,ip_hash,created_at',
    'auth_failures:user_id,kind,at',
    'bio_pages:id,workspace_id,brand_id,slug,title,bio,avatar_media_id,links,show_posts,theme,updated_at,created_at,blocks,appearance,seo_title,seo_description,share_media_id,badge',
    'bio_views:page_id,day,views,clicks,referrers,items',
    'bio_visits:page_id,visitor,seen_at',
    'brands:id,workspace_id,name,color,avatar,needs_approval,created_at,credit_limit,voice,avoid,hashtags,website,style,style_read_at,external_id',
    'campaigns:id,workspace_id,brand_id,name,tone,created_by,created_at',
    'channel_groups:id,workspace_id,brand_id,name,channel_ids,created_by,created_at',
    'channel_lost:id,workspace_id,channel_id,brand_id,lost_at,resolved_at',
    'channel_secrets:channel_id,access_token,refresh_token,expires_at,extra',
    'channels:id,workspace_id,network,account_id,name,username,avatar,status,created_at,brand_id,reconnect_at,text_limit',
    'connect_links:id,workspace_id,brand_id,created_by,token_hash,expires_at,claimed_at,browser_hash,ended_at,created_at',
    'credit_entries:id,workspace_id,key,kind,seq,bucket,period,lot,expires_at,amount,brand_id,user_id,tool,model,post_id,note,created_at',
    'data_exports:id,workspace_id,user_id,kind,status,path,size,error,created_at,expires_at',
    'evergreen:post_id,workspace_id,every_weeks,next_at,last_at,last_post_id,error,created_by,created_at',
    'feeds:id,workspace_id,brand_id,url,title,channel_ids,template,mode,seen,last_item_guid,active,fetched_at,error,created_by,created_at',
    'generations:id,workspace_id,created_by,kind,model,prompt,aspect,seconds,source_media_id,endpoint,input,request_id,status_url,response_url,status,error,media_id,tries,check_after,locked_at,locked_by,created_at,finished_at,post_id,credits,reason,brand_id',
    'inbox_items:id,workspace_id,channel_id,kind,network_id,thread_id,parent_id,target_id,post_remote_id,post_url,post_text,url,author_id,author_name,author_handle,author_avatar,text,created_at,fetched_at,mine,status,liked,like_ref,hidden,reply_text,replied_at,replied_by,extra',
    'inbox_state:channel_id,cursor,fetched_at,error',
    'invites:id,workspace_id,email,role,brand_ids,token_hash,token,invited_by,expires_at,accepted_at,accepted_by,created_at',
    'jobs:id,kind,payload,run_after,attempts,max_attempts,locked_at,locked_by,done_at,last_error,created_at',
    'links:code,workspace_id,url,clicks,created_at,page_id,item',
    'login_devices:user_id,device,label,first_seen,last_seen',
    'media:id,workspace_id,path,name,mime,size,created_by,created_at,alt,brand_id,thumb_path',
    'members:workspace_id,user_id,role,created_at,brand_ids,tips',
    'metrics:channel_id,workspace_id,day,followers,posts,impressions,engagements',
    'mfa_backup_codes:id,user_id,code_hash,used_at,used_by,created_at',
    'notification_seen:user_id,workspace_id,seen_at',
    'nurture_log:workspace_id,user_id,step,period,sent_at',
    'oauth_clients:id,name,redirect_uris,created_at',
    'oauth_codes:hash,client_id,workspace_id,user_id,redirect_uri,challenge,resource,expires_at,used_at,grant_id',
    'oauth_grants:id,client_id,workspace_id,user_id,created_at,last_used_at,revoked_at',
    'oauth_states:state,workspace_id,user_id,network,verifier,created_at,input,brand_id,connect_link_id',
    'oauth_tokens:id,grant_id,access_hash,refresh_hash,access_expires_at,refresh_expires_at,rotated_at,created_at',
    'partner_connects:id,workspace_id,brand_id,created_by,key_id,network,return_url,state_hash,kept,expires_at,used_at,pick_hash,pick_accounts,pick_expires_at,picked_at,created_at',
    'policy_acceptances:user_id,document,version,source,accepted_at',
    'post_comments:id,post_id,workspace_id,author,author_name,kind,body,created_at',
    'post_metrics:target_id,workspace_id,channel_id,fetched_at,views,reach,impressions,likes,comments,shares,saves,clicks,engagement',
    'post_targets:id,post_id,workspace_id,channel_id,status,remote_id,url,error,published_at,text,settings,note,deleted_at,parts,failed_at,sending,unsure,rescued',
    'posts:id,workspace_id,created_by,text,media_ids,status,publish_at,created_at,updated_at,brand_id,submitted_by,thread,campaign_id',
    'rate_counts:bucket,window_start,count',
    'reports:id,workspace_id,brand_id,name,range_days,sections,notes,schedule,send_to,queued_period,last_sent_at,token_hash,token,logo_media_id,accent,created_by,created_at',
    'review_links:brand_id,workspace_id,token_hash,token,created_by,created_at',
    'runner_beats:machine,beat_at,started_at,version',
    'signatures:id,workspace_id,brand_id,name,text,is_default,created_by,created_at,updated_at',
    'snippets:id,workspace_id,name,body,created_at',
    'subprocessor_notice_sends:vendor_id,starts,email_hash,sent_at',
    'subprocessor_notices:vendor_id,starts,created_at,done_at',
    'subprocessor_subscribers:id,email,confirm_hash,confirmed_at,unsub_hash,unsub_sealed,unsubscribed_at,created_at',
    'upkeep_runs:name,ran_at,ran_by,busy_until',
    'webhook_deliveries:id,webhook_id,workspace_id,event,event_id,body,attempts,max_attempts,run_after,locked_at,locked_by,done_at,status,error,created_at',
    'webhooks:id,workspace_id,created_by,url,events,secret,enabled,failures,last_status,last_error,last_delivered_at,created_at,kind',
    'workspaces:id,name,timezone,created_at,queue,plan,plan_status,stripe_customer_id,stripe_subscription_id,trial_ends_at,current_period_end,billing_interval,credit_anchor,auto_topup_pack,auto_topup_max,topup_wanted_at,deleting_at,require_mfa,old_plans_at'
  ] loop
    foreach col in array string_to_array(split_part(w, ':', 2), ',') loop
      if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = split_part(w, ':', 1) and column_name = col) then
        missing := missing || (split_part(w, ':', 1) || '.' || col);
      end if;
    end loop;
  end loop;
  if cardinality(missing) > 0 then raise exception 'An earlier file in supabase/migrations has not run. Missing: %', array_to_string(missing, ', '); end if;
end $$;

-- The newest file here that the app needs. Holds nothing private, so the deploy can read it with the public key.
create or replace function public.schema_version() returns int language sql immutable as $$ select 62 $$;

do $$
declare f text;
begin
  foreach f in array array['one_at_a_time(text, uuid)', 'post_is_heavy(uuid[], jsonb)', 'queue_sends(uuid)', 'cancel_sends(uuid)', 'post_is_sending(uuid)', 'save_post(jsonb)', 'move_post(uuid, uuid, timestamptz)', 'hold_post(uuid, uuid)', 'delete_post(uuid, uuid)', 'begin_send(uuid, bigint)', 'settle_post(uuid)', 'answer_unsure(uuid, uuid, uuid, boolean)', 'rescue_posts()', 'claim_publish_jobs(text, int, boolean)', 'save_channels(uuid, text, jsonb, uuid, int)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
grant execute on function public.schema_version() to anon, authenticated, service_role;

-- The server's own role reads every table. Supabase grants this by itself; one it missed used to fail without a word.
do $$
declare t text;
begin
  for t in select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not has_table_privilege('service_role', c.oid, 'SELECT') loop
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

notify pgrst, 'reload schema';
