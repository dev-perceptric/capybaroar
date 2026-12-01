-- The Solo plan ($15 a month). Apply in Studio before setting STRIPE_PRICE_SOLO, so a Solo subscription can be saved.
alter table public.workspaces drop constraint if exists workspaces_plan_check;
alter table public.workspaces add constraint workspaces_plan_check check (plan in ('free', 'solo', 'creator', 'pro', 'agency'));
