-- Keep the SECURITY DEFINER quota function out of exposed public schema.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;
alter function public.claim_football_api_request(integer, integer) set schema private;
revoke all on function private.claim_football_api_request(integer, integer) from public, anon, authenticated;
grant execute on function private.claim_football_api_request(integer, integer) to service_role;
create index if not exists football_api_cache_expires_at_idx
  on public.football_api_cache (expires_at);
