create table if not exists public.football_api_cache (
  cache_key text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null,
  provider_status integer not null default 200
);

create table if not exists public.football_api_usage (
  singleton boolean primary key default true check (singleton),
  usage_date date not null,
  request_count integer not null default 0 check (request_count between 0 and 80),
  last_request_at timestamptz
);

alter table public.football_api_cache enable row level security;
alter table public.football_api_usage enable row level security;
revoke all on public.football_api_cache, public.football_api_usage from public, anon, authenticated;
grant all on public.football_api_cache, public.football_api_usage to service_role;

create or replace function public.claim_football_api_request(
  p_min_interval_seconds integer default 600,
  p_daily_limit integer default 80
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_day date := (clock_timestamp() at time zone 'UTC')::date;
  v_usage public.football_api_usage%rowtype;
  v_retry_seconds integer;
begin
  if p_min_interval_seconds < 1 or p_min_interval_seconds > 86400
     or p_daily_limit < 1 or p_daily_limit > 80 then
    raise exception 'Invalid API quota parameters';
  end if;

  perform pg_advisory_xact_lock(823742, 135);
  insert into public.football_api_usage(singleton, usage_date, request_count, last_request_at)
  values (true, v_day, 0, null)
  on conflict (singleton) do nothing;

  select * into v_usage
  from public.football_api_usage
  where singleton = true
  for update;

  if v_usage.usage_date <> v_day then
    update public.football_api_usage
    set usage_date = v_day, request_count = 0, last_request_at = null
    where singleton = true
    returning * into v_usage;
  end if;

  if v_usage.request_count >= p_daily_limit then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'daily_limit',
      'request_count', v_usage.request_count,
      'retry_after_seconds', greatest(1, extract(epoch from ((v_now at time zone 'UTC')::date + 1)::timestamp at time zone 'UTC' - v_now)::integer)
    );
  end if;

  if v_usage.last_request_at is not null
     and v_usage.last_request_at > v_now - make_interval(secs => p_min_interval_seconds) then
    v_retry_seconds := greatest(1, ceil(extract(epoch from (v_usage.last_request_at + make_interval(secs => p_min_interval_seconds) - v_now)))::integer);
    return jsonb_build_object(
      'allowed', false,
      'reason', 'cooldown',
      'request_count', v_usage.request_count,
      'retry_after_seconds', v_retry_seconds
    );
  end if;

  update public.football_api_usage
  set request_count = request_count + 1, last_request_at = v_now
  where singleton = true
  returning * into v_usage;

  return jsonb_build_object(
    'allowed', true,
    'request_count', v_usage.request_count,
    'remaining', greatest(0, p_daily_limit - v_usage.request_count)
  );
end;
$$;

revoke all on function public.claim_football_api_request(integer, integer) from public, anon, authenticated;
grant execute on function public.claim_football_api_request(integer, integer) to service_role;
