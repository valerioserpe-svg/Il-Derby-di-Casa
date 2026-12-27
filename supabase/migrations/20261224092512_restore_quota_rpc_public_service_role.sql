-- Keep the quota RPC in the default exposed schema used by supabase-js rpc().
-- Execution is restricted to the Edge Function service role.
alter function private.claim_football_api_request(integer, integer) set schema public;
revoke all on function public.claim_football_api_request(integer, integer) from public, anon, authenticated;
grant execute on function public.claim_football_api_request(integer, integer) to service_role;
