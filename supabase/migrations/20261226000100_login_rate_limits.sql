create table if not exists public.login_rate_limits (
  fingerprint text primary key check (fingerprint ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default clock_timestamp(),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  blocked_until timestamptz,
  updated_at timestamptz not null default clock_timestamp()
);

create index if not exists login_rate_limits_updated_at_idx
  on public.login_rate_limits (updated_at);

alter table public.login_rate_limits enable row level security;
revoke all on public.login_rate_limits from public, anon, authenticated, service_role;

create or replace function public.claim_login_attempt(
  p_fingerprint text,
  p_limit integer default 10,
  p_window_seconds integer default 900,
  p_block_seconds integer default 900
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_row public.login_rate_limits%rowtype;
  v_retry_seconds integer;
begin
  if p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}
    raise exception 'Invalid login rate limit parameters';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_fingerprint, 0));

  delete from public.login_rate_limits
  where updated_at < v_now - interval '48 hours';

  insert into public.login_rate_limits(fingerprint, window_started_at, attempt_count, blocked_until, updated_at)
  values (p_fingerprint, v_now, 0, null, v_now)
  on conflict (fingerprint) do nothing;

  select * into v_row
  from public.login_rate_limits
  where fingerprint = p_fingerprint
  for update;

  if v_row.blocked_until is not null and v_row.blocked_until > v_now then
    v_retry_seconds := greatest(1, ceil(extract(epoch from (v_row.blocked_until - v_now)))::integer);
    return jsonb_build_object('allowed', false, 'reason', 'blocked', 'attempt_count', v_row.attempt_count,
      'retry_after_seconds', v_retry_seconds);
  end if;

  if v_row.window_started_at <= v_now - make_interval(secs => p_window_seconds) then
    update public.login_rate_limits
    set window_started_at = v_now, attempt_count = 0, blocked_until = null, updated_at = v_now
    where fingerprint = p_fingerprint
    returning * into v_row;
  end if;

  if v_row.attempt_count >= p_limit then
    update public.login_rate_limits
    set blocked_until = v_now + make_interval(secs => p_block_seconds), updated_at = v_now
    where fingerprint = p_fingerprint
    returning * into v_row;
    return jsonb_build_object('allowed', false, 'reason', 'limit_reached', 'attempt_count', v_row.attempt_count,
      'retry_after_seconds', p_block_seconds);
  end if;

  update public.login_rate_limits
  set attempt_count = attempt_count + 1, updated_at = v_now
  where fingerprint = p_fingerprint
  returning * into v_row;

  return jsonb_build_object('allowed', true, 'attempt_count', v_row.attempt_count,
    'remaining', greatest(0, p_limit - v_row.attempt_count), 'retry_after_seconds', 0);
end;
$$;

revoke all on function public.claim_login_attempt(text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_login_attempt(text, integer, integer, integer) to service_role;

     or p_limit is null or p_limit < 1 or p_limit > 100
     or p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400
     or p_block_seconds is null or p_block_seconds < 1 or p_block_seconds > 86400 then
    raise exception 'Invalid login rate limit parameters';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_fingerprint, 0));

  delete from public.login_rate_limits
  where updated_at < v_now - interval '48 hours';

  insert into public.login_rate_limits(fingerprint, window_started_at, attempt_count, blocked_until, updated_at)
  values (p_fingerprint, v_now, 0, null, v_now)
  on conflict (fingerprint) do nothing;

  select * into v_row
  from public.login_rate_limits
  where fingerprint = p_fingerprint
  for update;

  if v_row.blocked_until is not null and v_row.blocked_until > v_now then
    v_retry_seconds := greatest(1, ceil(extract(epoch from (v_row.blocked_until - v_now)))::integer);
    return jsonb_build_object('allowed', false, 'reason', 'blocked', 'attempt_count', v_row.attempt_count,
      'retry_after_seconds', v_retry_seconds);
  end if;

  if v_row.window_started_at <= v_now - make_interval(secs => p_window_seconds) then
    update public.login_rate_limits
    set window_started_at = v_now, attempt_count = 0, blocked_until = null, updated_at = v_now
    where fingerprint = p_fingerprint
    returning * into v_row;
  end if;

  if v_row.attempt_count >= p_limit then
    update public.login_rate_limits
    set blocked_until = v_now + make_interval(secs => p_block_seconds), updated_at = v_now
    where fingerprint = p_fingerprint
    returning * into v_row;
    return jsonb_build_object('allowed', false, 'reason', 'limit_reached', 'attempt_count', v_row.attempt_count,
      'retry_after_seconds', p_block_seconds);
  end if;

  update public.login_rate_limits
  set attempt_count = attempt_count + 1, updated_at = v_now
  where fingerprint = p_fingerprint
  returning * into v_row;

  return jsonb_build_object('allowed', true, 'attempt_count', v_row.attempt_count,
    'remaining', greatest(0, p_limit - v_row.attempt_count), 'retry_after_seconds', 0);
end;
$$;

revoke all on function public.claim_login_attempt(text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_login_attempt(text, integer, integer, integer) to service_role;
