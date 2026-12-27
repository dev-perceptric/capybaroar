-- The new plans ($29, $49 and $99 for 3, 5 and 30 accounts, with AI media as pay as you go). Everyone is on them: nobody
-- was paying when they came out. old_plans_at can keep a workspace on the plans from before (plans.ts): set it to a time
-- for that workspace, and a subscription started after that time moves it to the new ones (billing.ts).
-- The app works without this column. Running it again changes nothing.
alter table public.workspaces add column if not exists old_plans_at timestamptz;
notify pgrst, 'reload schema';
