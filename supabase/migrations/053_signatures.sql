-- Signatures: a saved sign-off ("Thanks for reading, the Crumb & Co team") that the composer adds to the end of a
-- post's text. A signature belongs to one brand, or to the whole workspace when brand_id is null. Each scope (a brand,
-- or the whole workspace) has at most one default, which a new post starts with. Owners and admins manage them in
-- Settings, Brands, like the brand kit. Rules for the text are in src/lib/signatureRules.ts.
--
-- App only: not in the REST API or MCP. The app reads and writes with the service role (030_lockdown.sql), so there are
-- no grants to anon or authenticated; the read policy is there in case access is ever given back. Safe to run twice.
create table if not exists public.signatures (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  brand_id uuid references public.brands on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  text text not null check (char_length(text) between 1 and 500),
  is_default boolean not null default false,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists signatures_ws on public.signatures (workspace_id, created_at);
-- One default per brand, and one for the whole workspace.
create unique index if not exists signatures_default_brand on public.signatures (brand_id) where is_default and brand_id is not null;
create unique index if not exists signatures_default_ws on public.signatures (workspace_id) where is_default and brand_id is null;

alter table public.signatures enable row level security;
-- Brand-limited members see their brands' signatures and the workspace's own; everyone else sees all of them.
drop policy if exists read_signatures on public.signatures;
create policy read_signatures on public.signatures for select to authenticated
  using (public.sees_brand(workspace_id, brand_id) or (brand_id is null and public.is_member(workspace_id)));
revoke all on public.signatures from anon, authenticated;
grant all on public.signatures to service_role;

notify pgrst, 'reload schema';
