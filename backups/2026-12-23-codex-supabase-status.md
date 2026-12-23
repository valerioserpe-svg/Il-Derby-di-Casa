# Supabase status report — 23 December 2026

## Development environment
Test project `Il-derby-di-casa-test` (`zpzoneiujrmffibwefwv`) is ACTIVE_HEALTHY.
Migrations `20261223203825 api_football_cache_quota` and `20261223210703 harden_football_quota_private_schema` are applied.
The cache and usage tables have RLS enabled. The quota function is in schema `private`; database privilege inspection confirms EXECUTE denied to anon/authenticated and allowed to service_role.
The Dashboard screenshot supplied by the user shows the secret names `API_FOOTBALL_KEY` and `DERBY_SESSION_SECRET` configured. Values were not accessed.

Only `derby-auth` is deployed in test. `football-data` is still source-only and needs a test deployment after CI passes. No live API-Football request has been made.

## Production environment
Production project ref `jnxwcjzmfnqkscmlwebk` was not changed. Its Supabase issue checks returned no findings.

## Remaining checks
- Final CI on snapshot commit `fa0cb48890c9986c1b1d3de74cf2e6bef0732b7a`.
- Deploy/test the new Edge Function in test only.
- Exercise preflight, method guard, invalid/expired HMAC token, CORS, provider response, stale-cache fallback and quota gates.
- Test frontend synchronization on both devices.
- No production rollout is included in this report.
