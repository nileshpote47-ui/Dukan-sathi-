-- Phase 10, Stage C3: mobile number sign-in (Supabase phone OTP).
--
-- 1. Limits against SMS-pumping fraud, counted per mobile number and per network address BEFORE an SMS
--    is asked for (each SMS costs money). Subjects are stored only as keyed hashes made on the server
--    (HMAC with the server secret): no number or address is kept. Only the Dukaan Sathi server can
--    count (it knows the server secret in Vault), so nobody can fill or read the counters through the API.
-- 2. Admin user lists show the mobile number of owners who signed in without an email.

create table public.auth_rate_counters (
  subject text not null check (subject ~ '^[0-9a-f]{64}$'),
  action text not null check (action ~ '^[a-z_]{1,40}$'),
  window_start timestamptz not null,
  hits integer not null default 0 check (hits >= 0),
  primary key (subject, action, window_start)
);

comment on table public.auth_rate_counters is
  'Sign-in code limits per hashed mobile number / network address (Phase 10). Written only by auth_rate_hit().';

alter table public.auth_rate_counters enable row level security;
revoke all on table public.auth_rate_counters from anon, authenticated;

create index auth_rate_counters_window_idx on public.auth_rate_counters (window_start);

-- Counts one sign-in code request (or code check) and returns true while the subject is within the limit.
-- Called by the server for signed-out visitors too (anon), so it is gated by the server secret.
create or replace function public.auth_rate_hit(p_secret text, p_action text, p_subject text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz;
  v_hits integer;
begin
  perform public.publishing_assert_server(p_secret);
  if p_action is null or p_action !~ '^[a-z_]{1,40}$'
     or p_subject is null or p_subject !~ '^[0-9a-f]{64}$'
     or p_limit is null or p_limit not between 1 and 1000
     or p_window_seconds is null or p_window_seconds not between 60 and 172800 then
    raise exception 'auth_rate:invalid' using errcode = '22023';
  end if;

  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.auth_rate_counters as c (subject, action, window_start, hits)
  values (p_subject, p_action, v_window, 1)
  on conflict (subject, action, window_start) do update set hits = c.hits + 1
  returning c.hits into v_hits;

  -- Keep the table small: windows older than two days are no longer needed by any limit.
  delete from public.auth_rate_counters where window_start < now() - interval '2 days';

  return v_hits <= p_limit;
end;
$$;

revoke execute on function public.auth_rate_hit(text, text, text, integer, integer) from public;
grant execute on function public.auth_rate_hit(text, text, text, integer, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Admin: show and search the mobile number; "confirmed" covers phone sign-ins.
-- ---------------------------------------------------------------------------

create or replace function public.admin_list_users(p_search text, p_limit integer, p_offset integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_search text := nullif(trim(p_search), '');
  v_digits text := nullif(regexp_replace(coalesce(p_search, ''), '[^0-9]', '', 'g'), '');
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  perform public.admin_authorize('ADMIN_VIEW_USERS', null, null, jsonb_build_object('search', left(v_search, 60), 'offset', v_offset));
  return (
    with filtered as (
      select u.id, u.email, u.phone, u.created_at, u.last_sign_in_at, u.email_confirmed_at, u.phone_confirmed_at, u.banned_until
      from auth.users u
      where v_search is null
         or u.email ilike '%' || v_search || '%'
         or u.id::text = v_search
         or (char_length(v_digits) >= 4 and u.phone like '%' || v_digits || '%')
    )
    select jsonb_build_object(
      'total', (select count(*) from filtered),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', f.id, 'email', f.email, 'phone', nullif(f.phone, ''), 'created_at', f.created_at, 'last_sign_in_at', f.last_sign_in_at,
          'confirmed', f.email_confirmed_at is not null or f.phone_confirmed_at is not null,
          'banned', f.banned_until is not null and f.banned_until > now(),
          'is_admin', exists (select 1 from public.admin_users a where a.user_id = f.id),
          'business', (select jsonb_build_object('id', b.id, 'name', b.business_name) from public.businesses b where b.owner_id = f.id order by b.created_at limit 1)
        ) order by f.created_at desc)
        from (select * from filtered order by created_at desc limit v_limit offset v_offset) f
      ), '[]'::jsonb)
    )
  );
end;
$$;

create or replace function public.admin_user_detail(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.admin_authorize('ADMIN_VIEW_USER', 'user', p_user_id::text);
  return (
    select jsonb_build_object(
      'id', u.id, 'email', u.email, 'phone', nullif(u.phone, ''), 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
      'confirmed', u.email_confirmed_at is not null or u.phone_confirmed_at is not null,
      'banned', u.banned_until is not null and u.banned_until > now(),
      'is_admin', exists (select 1 from public.admin_users a where a.user_id = u.id),
      'language', (select p.preferred_language from public.profiles p where p.user_id = u.id),
      'businesses', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.business_name, 'category', b.business_category, 'onboarded', b.onboarding_completed_at is not null)) from public.businesses b where b.owner_id = u.id), '[]'::jsonb),
      'activity', jsonb_build_object(
        'content', (select count(*) from public.content_items c where c.owner_id = u.id),
        'content_30d', (select count(*) from public.content_items c where c.owner_id = u.id and c.created_at > now() - interval '30 days'),
        'published', (select count(*) from public.publishing_jobs j where j.owner_id = u.id and j.status = 'PUBLISHED'),
        'ai_30d', (select count(*) from public.usage_ledger l where l.owner_id = u.id and l.transaction_type = 'USAGE' and l.state = 'COMMITTED' and l.feature_key = 'ai_text_generation' and l.created_at > now() - interval '30 days')
      )
    )
    from auth.users u where u.id = p_user_id
  );
end;
$$;
