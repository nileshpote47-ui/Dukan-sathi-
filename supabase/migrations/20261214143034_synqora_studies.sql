-- "Synqora अभ्यास" — DukaanSathi's side of the Synqora business study (owner's choice 2026-12-14: "Synqora अभ्यास —
-- DukaanSathi बाजू"; plan in docs/SYNQORA_INTEGRATION_PLAN.md, option A).
--
-- On the owner's tap, after a consent screen, the server sends ONLY the shop's business details to Synqora, which
-- studies the local market and calls back with the study. One row per request: PENDING until Synqora calls back
-- (READY with the study, or FAILED), DELETED when the owner removes a study (its content is removed; the row stays so
-- the monthly limit holds). One study per shop per India-time calendar month; a failed or lost request is not
-- counted. Owners read only their own rows and never write them directly: only the functions below do.

create table public.synqora_studies (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'PENDING' check (status in ('PENDING', 'READY', 'FAILED', 'DELETED')),
  -- What the owner chose on the consent screen (sent with the request).
  sales_mode text not null check (sales_mode in ('offline', 'online', 'both')),
  language text not null check (language in ('mr', 'hi', 'en')),
  study jsonb check (study is null or (jsonb_typeof(study) = 'object' and pg_column_size(study) <= 200000)),
  requested_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint synqora_studies_study_when_ready check ((status = 'READY') = (study is not null))
);
comment on table public.synqora_studies is
  'Synqora business studies asked for by the owner (one per India-time month). Written only by synqora_study_begin/release/finish/forget.';

create index synqora_studies_business_idx on public.synqora_studies (business_id, requested_at desc);
create index synqora_studies_owner_idx on public.synqora_studies (owner_id);

revoke all on public.synqora_studies from anon, authenticated;
grant select on public.synqora_studies to authenticated;

alter table public.synqora_studies enable row level security;
create policy "Owners read their Synqora studies" on public.synqora_studies
  for select to authenticated using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Claim a study for the signed-in owner's shop, before the server asks Synqora (server secret).
-- Returns {ok: true, id} or {ok: false, reason: 'pending' | 'month', next_at}.
-- ---------------------------------------------------------------------------
create or replace function public.synqora_study_begin(p_secret text, p_sales_mode text, p_language text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_local timestamp := now() at time zone 'Asia/Kolkata';
  v_month_start timestamptz := (date_trunc('month', now() at time zone 'Asia/Kolkata')) at time zone 'Asia/Kolkata';
  v_id uuid;
begin
  perform public.publishing_assert_server(p_secret);
  if v_uid is null then
    raise exception 'synqora:unauthenticated' using errcode = '42501';
  end if;
  if p_sales_mode is null or p_sales_mode not in ('offline', 'online', 'both')
     or p_language is null or p_language not in ('mr', 'hi', 'en') then
    raise exception 'synqora:invalid' using errcode = '22023';
  end if;

  select id into v_business from public.businesses where owner_id = v_uid and onboarding_completed_at is not null;
  if v_business is null then
    raise exception 'synqora:no_business' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('synqora_studies:' || v_business::text));

  -- A request Synqora never answered within 2 hours is given up (and not counted).
  update public.synqora_studies set status = 'FAILED', finished_at = now()
   where business_id = v_business and status = 'PENDING' and requested_at < now() - interval '2 hours';
  -- Keep the table small: only this month is ever counted.
  delete from public.synqora_studies
   where business_id = v_business and status in ('FAILED', 'DELETED') and requested_at < v_month_start - interval '40 days';

  if exists (select 1 from public.synqora_studies where business_id = v_business and status = 'PENDING') then
    return jsonb_build_object('ok', false, 'reason', 'pending');
  end if;
  if exists (select 1 from public.synqora_studies
              where business_id = v_business and status in ('READY', 'DELETED') and requested_at >= v_month_start) then
    return jsonb_build_object('ok', false, 'reason', 'month',
      'next_at', (date_trunc('month', v_local) + interval '1 month') at time zone 'Asia/Kolkata');
  end if;

  insert into public.synqora_studies (business_id, owner_id, sales_mode, language)
  values (v_business, v_uid, p_sales_mode, p_language)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- Gives a request back when Synqora did not accept it (only the owner's own, only within 10 minutes).
create or replace function public.synqora_study_release(p_secret text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.publishing_assert_server(p_secret);
  delete from public.synqora_studies
   where id = p_id and owner_id = auth.uid() and status = 'PENDING' and requested_at > now() - interval '10 minutes';
end;
$$;

-- Synqora's answer (from the signed callback route, which has no signed-in owner; server secret). Only a request
-- DukaanSathi made and that is still waiting is changed. Returns 'saved', 'not_pending' or 'unknown'.
create or replace function public.synqora_study_finish(p_secret text, p_id uuid, p_status text, p_study jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  perform public.publishing_assert_server(p_secret);
  if p_status is null or p_status not in ('READY', 'FAILED') or (p_status = 'READY') <> (p_study is not null) then
    raise exception 'synqora:invalid' using errcode = '22023';
  end if;
  select status into v_status from public.synqora_studies where id = p_id for update;
  if v_status is null then
    return 'unknown';
  end if;
  if v_status <> 'PENDING' then
    return 'not_pending';
  end if;
  update public.synqora_studies
     set status = p_status, study = case when p_status = 'READY' then p_study end, finished_at = now()
   where id = p_id;
  return 'saved';
end;
$$;

-- The owner removes a study: its content goes, the row stays for the monthly limit (a failed one is removed).
-- Returns true when something was removed.
create or replace function public.synqora_study_forget(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  select status into v_status from public.synqora_studies where id = p_id and owner_id = auth.uid() for update;
  if v_status = 'READY' then
    update public.synqora_studies set status = 'DELETED', study = null where id = p_id;
    return true;
  elsif v_status = 'FAILED' then
    delete from public.synqora_studies where id = p_id;
    return true;
  end if;
  return false;
end;
$$;

revoke execute on function public.synqora_study_begin(text, text, text) from public, anon;
grant execute on function public.synqora_study_begin(text, text, text) to authenticated;
revoke execute on function public.synqora_study_release(text, uuid) from public, anon;
grant execute on function public.synqora_study_release(text, uuid) to authenticated;
-- The callback route runs without a signed-in owner; the server secret guards it.
revoke execute on function public.synqora_study_finish(text, uuid, text, jsonb) from public;
grant execute on function public.synqora_study_finish(text, uuid, text, jsonb) to anon, authenticated;
revoke execute on function public.synqora_study_forget(uuid) from public, anon;
grant execute on function public.synqora_study_forget(uuid) to authenticated;
