-- Run after 065. The iPhone app's sign-in comes back on the app's own address, capybaroar://signed-in, which needs no
-- check with Apple first. Builds up to 1.0.0 (3) use the https one, so it stays. Running it again changes nothing.

update public.oauth_clients
set redirect_uris = array['capybaroar://signed-in', 'https://app.capybaroar.com/app/signed-in']
where id = 'cbc_capybaroar_iphone';

create or replace function public.schema_version() returns int language sql immutable as $$ select 66 $$;

notify pgrst, 'reload schema';
