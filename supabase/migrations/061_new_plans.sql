-- The new plans ($29, $49 and $99 for 3, 5 and 30 accounts, with AI media as pay as you go). Every workspace that
-- exists now keeps the plans it signed up to: old_plans_at says when that was settled, and null means the new plans
-- (plans.ts). A subscription started after that time moves its workspace to the new plans (billing.ts).
-- Apply in Studio right before the new site and app go live. Running it again changes nothing.
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'workspaces' and column_name = 'old_plans_at') then
    alter table public.workspaces add column old_plans_at timestamptz;
    update public.workspaces set old_plans_at = now();
  end if;
end $$;
notify pgrst, 'reload schema';
