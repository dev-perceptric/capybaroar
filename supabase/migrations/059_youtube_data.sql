-- YouTube data that outlived its channel (Google's review of the app). Safe to run twice.
-- From this version on, the audit log never holds a YouTube channel's name and the agent can't read YouTube
-- (src/lib/appOnly.ts). This clears what was written before:
-- 1. The names of YouTube channels in the audit log (the events stay, under "YouTube channel").
-- 2. What the agent's tools answered about YouTube in saved chats (the messages people read stay).
-- 3. Finished webhook deliveries about YouTube channels.
begin;

alter table public.audit_events disable trigger audit_events_guard;
update public.audit_events e
   set target_label = 'YouTube channel'
 where e.target_type = 'channel'
   and e.target_label is distinct from 'YouTube channel'
   and (e.meta->>'network' = 'youtube' or exists (select 1 from public.channels c where c.id::text = e.target_id and c.network = 'youtube'));
alter table public.audit_events enable trigger audit_events_guard;

update public.agent_messages m
   set content = (
     select jsonb_agg(case when b->>'type' = 'tool_result' and (b->'content')::text ilike '%youtube%' then b || '{"content": "Removed"}'::jsonb else b end order by i)
       from jsonb_array_elements(m.content) with ordinality as x(b, i))
 where jsonb_typeof(m.content) = 'array'
   and m.content::text ilike '%youtube%'
   and exists (select 1 from jsonb_array_elements(m.content) b where b->>'type' = 'tool_result' and (b->'content')::text ilike '%youtube%');

delete from public.webhook_deliveries where done_at is not null and body ilike '%"network":"youtube"%';

commit;
