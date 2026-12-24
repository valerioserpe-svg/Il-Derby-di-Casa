-- The browser communicates only through the authenticated derby-auth Edge Function.
-- Direct Data API access to the shared room state is intentionally disabled.
drop policy if exists derby_state_all on public.derby_state;
revoke all on table public.derby_state from public, anon, authenticated, service_role;
grant select, insert, update on table public.derby_state to service_role;
