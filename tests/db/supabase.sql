-- The parts of Supabase the migrations build on, for a bare Postgres (tests/db/up.sh).
create role anon; create role authenticated; create role supabase_auth_admin; create role service_role bypassrls; create role authenticator login password 'x' noinherit; grant anon, authenticated, service_role to authenticator;
create schema auth; create schema storage; create schema extensions;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}', created_at timestamptz default now(), last_sign_in_at timestamptz);
create table auth.sessions(id uuid, user_id uuid, created_at timestamptz, updated_at timestamptz, refreshed_at timestamp);
create table auth.refresh_tokens(id bigint, user_id text); create table auth.mfa_factors(id uuid, user_id uuid, status text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::json->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claims',true)::json->>'role' $$;
create table storage.buckets(id text primary key, name text, public boolean, allowed_mime_types text[], file_size_limit bigint);
create table storage.objects(id uuid, bucket_id text, name text, owner uuid);
grant usage on schema public, auth, storage to anon, authenticated, service_role;
-- The person the tests act as.
insert into auth.users(id, email) values ('11111111-1111-1111-1111-111111111111', 'maya@example.test'),
  ('22222222-2222-4222-8222-222222222222', 'ed@example.test'), ('33333333-3333-4333-8333-333333333333', 'cleo@example.test');
-- Supabase lets its three roles at everything new in public; the migrations have to take back what they shouldn't have.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
