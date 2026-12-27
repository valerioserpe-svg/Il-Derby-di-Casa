-- Keep the DDL event trigger active while removing its function from the exposed RPC surface.
-- PostgreSQL event triggers invoke their bound function as part of DDL processing;
-- client roles do not need EXECUTE on the function through PostgREST.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
