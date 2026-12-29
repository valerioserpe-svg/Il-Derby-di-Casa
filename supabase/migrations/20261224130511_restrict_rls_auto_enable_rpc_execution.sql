-- Keep the DDL event trigger active while removing its function from the exposed RPC surface.
-- PostgreSQL event triggers invoke their bound function as part of DDL processing;
-- client roles do not need EXECUTE on the function through PostgREST.
-- Fresh preview databases may not contain the platform-created helper, so guard
-- the privilege change without creating or replacing that helper.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
