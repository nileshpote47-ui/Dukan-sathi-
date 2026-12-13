-- Competitor features, stage 7 (owner's decisions 2026-12-13): renewal reminders by email and phone notification.
--
-- The app already shows in-app reminders (Home, bell) for the website's paid year (30, 15, 7, 1 days before and on
-- the last day) and the free Starter month (7, 3, 1 days before). This stage sends the same reminders, on the same
-- days, by email (Resend, from the app's own domain) and as a notification on phones where the owner turned them on
-- (standard Web Push; no WhatsApp: DukaanSathi has no approved WhatsApp number yet), and adds the 7-day trial
-- (2 days before and on the last day). Owners can turn reminder emails off (Settings, or the link in every email);
-- in-app reminders always stay.
--
-- What decides a reminder is computed by the app from saved dates only (lib/billing/products.ts). The database
-- gives the server the candidates (shops whose website year, free month or trial ends soon), records each reminder
-- sent so it goes out once per stage and channel, and a daily job (about 10:00 India time) asks the app to send.
-- Everything a server does across shops goes through functions that check the server secret (publishing_assert_server),
-- because the app has no service-role key (the daily job and the email "stop" link run without a signed-in owner, so
-- these functions are callable by anon and authenticated; without the secret they refuse).

-- ---------------------------------------------------------------------------
-- Owner's choice: reminder emails (on by default)
-- ---------------------------------------------------------------------------

alter table public.profiles add column reminder_emails boolean not null default true;
comment on column public.profiles.reminder_emails is
  'Owner wants renewal reminder emails (website year, free month, trial). Turned off in Settings or by the link in an email. In-app reminders always stay.';
grant insert (reminder_emails), update (reminder_emails) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Phones where the owner turned notifications on (Web Push subscriptions)
-- ---------------------------------------------------------------------------

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The browser's push address: a long random https URL at a known push service (Google, Mozilla, Apple, Microsoft).
  -- The server sends to this address, so only these hosts (no other server can be made a target). Same list as
  -- PUSH_ENDPOINT in lib/reminders/push-endpoint.ts: change both together.
  endpoint text not null unique check (
    endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[^[:space:]]+$'
    and char_length(endpoint) <= 1000),
  -- The browser's public key and auth secret for encrypting the notification (base64url).
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}={0,2}$'),
  auth_key text not null check (auth_key ~ '^[A-Za-z0-9_-]{16,32}={0,2}$'),
  created_at timestamptz not null default now(),
  last_sent_at timestamptz
);
create index push_subscriptions_owner_idx on public.push_subscriptions (owner_id);

comment on table public.push_subscriptions is
  'Phones/browsers where the owner turned on reminder notifications (Web Push). Saved only through push_save_subscription(); removed by the owner or when the push service says the address is gone.';

revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
alter table public.push_subscriptions enable row level security;
create policy "Owners read their notification phones" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owners remove their notification phones" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = owner_id);

-- Saves this phone for the signed-in owner. A phone has one push address: if another account used it before on the
-- same phone, the address moves to the owner who turned it on now (so the old account's reminders stop showing
-- there). Keeps the owner's 10 newest phones.
create or replace function public.push_save_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'push:not_signed_in' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth_key)
  values (v_uid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set owner_id = excluded.owner_id, p256dh = excluded.p256dh, auth_key = excluded.auth_key, created_at = now(), last_sent_at = null
  returning id into v_id;
  delete from public.push_subscriptions p
  where p.owner_id = v_uid
    and p.id in (select q.id from public.push_subscriptions q where q.owner_id = v_uid order by q.created_at desc offset 10);
  return v_id;
end;
$$;
revoke execute on function public.push_save_subscription(text, text, text) from public, anon;
grant execute on function public.push_save_subscription(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Reminders sent (once per shop, reminder, end date, stage and channel)
-- ---------------------------------------------------------------------------

create table public.reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  kind text not null check (kind in ('website', 'free_month', 'trial')),
  period_end timestamptz not null,
  stage smallint not null check (stage between 0 and 30),
  channel text not null check (channel in ('email', 'push')),
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed', 'skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reminder_deliveries_once unique (business_id, kind, period_end, stage, channel)
);
comment on table public.reminder_deliveries is
  'Renewal reminders sent by email or phone notification. A row is made before sending, so a reminder never goes twice (also not after a failure). Server only.';

create trigger reminder_deliveries_touch before update on public.reminder_deliveries
  for each row execute function public.set_updated_at();

revoke all on public.reminder_deliveries from anon, authenticated;
alter table public.reminder_deliveries enable row level security;
-- No policies: only the server functions below read or write it.

-- ---------------------------------------------------------------------------
-- Server functions (server secret)
-- ---------------------------------------------------------------------------

-- Shops with a reminder window open at p_now: the website's paid year ends within 32 days (Automatic path, public),
-- the free Starter month or the trial is the current plan and ends within 9 days (and no paid plan is waiting to
-- start). With the owner's language, confirmed email, email choice, notification phones and reminders already sent.
create or replace function public.reminders_due(p_secret text, p_now timestamptz default now())
returns table (
  business_id uuid,
  owner_id uuid,
  business_name text,
  language text,
  email text,
  reminder_emails boolean,
  site_paid_until timestamptz,
  free_month_end timestamptz,
  trial_end timestamptz,
  push jsonb,
  sent jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.publishing_assert_server(p_secret);
  return query
  with shops as (
    select
      b.id,
      b.owner_id,
      b.business_name,
      (select w.paid_until from public.shop_websites w
        join public.business_setup s on s.business_id = w.business_id
        where w.business_id = b.id and s.setup_path = 'AUTOMATIC' and w.status = 'PUBLISHED'
          and w.paid_until > p_now and w.paid_until <= p_now + interval '32 days') as site_paid_until,
      cur.provider as cur_provider,
      cur.current_period_end as cur_end,
      exists (select 1 from public.business_subscriptions a where a.business_id = b.id and a.status = 'AUTHENTICATED') as waiting
    from public.businesses b
    left join lateral (
      select s.provider, s.current_period_end
      from public.business_subscriptions s
      where s.business_id = b.id
        and s.status = 'ACTIVE'
        and s.current_period_end is not null
        and p_now < s.current_period_end + case when s.provider in ('free_month', 'trial') then interval '0' else interval '1 day' end
      order by s.current_period_start desc nulls last, s.created_at desc
      limit 1
    ) cur on true
  ),
  due as (
    select
      sh.*,
      case when sh.cur_provider = 'free_month' and not sh.waiting and sh.cur_end <= p_now + interval '9 days' then sh.cur_end end as free_month_end,
      case when sh.cur_provider = 'trial' and not sh.waiting and sh.cur_end <= p_now + interval '9 days' then sh.cur_end end as trial_end
    from shops sh
  )
  select
    d.id,
    d.owner_id,
    d.business_name,
    coalesce(p.preferred_language, 'en'),
    case when u.email_confirmed_at is not null and u.deleted_at is null then u.email::text end,
    coalesce(p.reminder_emails, true),
    d.site_paid_until,
    d.free_month_end,
    d.trial_end,
    coalesce((select jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth_key) order by ps.created_at desc)
      from public.push_subscriptions ps where ps.owner_id = d.owner_id), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('kind', r.kind, 'period_end', r.period_end, 'stage', r.stage, 'channel', r.channel))
      from public.reminder_deliveries r where r.business_id = d.id and r.created_at > p_now - interval '60 days'), '[]'::jsonb)
  from due d
  join auth.users u on u.id = d.owner_id
  left join public.profiles p on p.user_id = d.owner_id
  where d.site_paid_until is not null or d.free_month_end is not null or d.trial_end is not null;
end;
$$;
revoke execute on function public.reminders_due(text, timestamptz) from public;
grant execute on function public.reminders_due(text, timestamptz) to anon, authenticated;

-- Claims one reminder before it is sent. Returns its id, or null when it was already claimed (sent or tried).
create or replace function public.reminders_begin(p_secret text, p_business_id uuid, p_kind text, p_period_end timestamptz, p_stage integer, p_channel text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform public.publishing_assert_server(p_secret);
  insert into public.reminder_deliveries (business_id, kind, period_end, stage, channel)
  values (p_business_id, p_kind, p_period_end, p_stage, p_channel)
  on conflict on constraint reminder_deliveries_once do nothing
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.reminders_begin(text, uuid, text, timestamptz, integer, text) from public;
grant execute on function public.reminders_begin(text, uuid, text, timestamptz, integer, text) to anon, authenticated;

-- How a claimed reminder ended: sent, failed (not tried again) or skipped (nothing to send it to).
create or replace function public.reminders_finish(p_secret text, p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.publishing_assert_server(p_secret);
  if p_status not in ('sent', 'failed', 'skipped') then
    raise exception 'reminders:bad_status' using errcode = '22023';
  end if;
  update public.reminder_deliveries set status = p_status where id = p_id and status = 'sending';
end;
$$;
revoke execute on function public.reminders_finish(text, uuid, text) from public;
grant execute on function public.reminders_finish(text, uuid, text) to anon, authenticated;

-- After a notification: the push service accepted it (last_sent_at), or said the address is gone (removed).
create or replace function public.reminders_push_result(p_secret text, p_endpoint text, p_gone boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.publishing_assert_server(p_secret);
  if p_gone then
    delete from public.push_subscriptions where endpoint = p_endpoint;
  else
    update public.push_subscriptions set last_sent_at = now() where endpoint = p_endpoint;
  end if;
end;
$$;
revoke execute on function public.reminders_push_result(text, text, boolean) from public;
grant execute on function public.reminders_push_result(text, text, boolean) to anon, authenticated;

-- "Stop reminder emails" from the link in an email (the app checks the link's signature first).
create or replace function public.reminders_email_off(p_secret text, p_owner_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.publishing_assert_server(p_secret);
  update public.profiles set reminder_emails = false where user_id = p_owner_id;
  return found;
end;
$$;
revoke execute on function public.reminders_email_off(text, uuid) from public;
grant execute on function public.reminders_email_off(text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Daily job (about 10:00 India time): asks the app to send, only when some reminder window is open
-- ---------------------------------------------------------------------------

create or replace function public.reminders_cron_tick()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  delete from public.reminder_deliveries where created_at < now() - interval '400 days';
  if not exists (
    select 1 from public.shop_websites w
    where w.status = 'PUBLISHED' and w.paid_until > now() and w.paid_until <= now() + interval '32 days'
  ) and not exists (
    select 1 from public.business_subscriptions s
    where s.provider in ('free_month', 'trial') and s.status = 'ACTIVE'
      and s.current_period_end > now() and s.current_period_end <= now() + interval '9 days'
  ) then
    return;
  end if;
  select s.decrypted_secret into v_url from vault.decrypted_secrets s where s.name = 'publishing_runner_url';
  select s.decrypted_secret into v_secret from vault.decrypted_secrets s where s.name = 'publishing_server_secret';
  if v_url is null or v_secret is null or v_url !~ '^https://' then
    return;
  end if;
  perform net.http_post(
    url := regexp_replace(v_url, '/api/publishing/run$', '/api/reminders/run'),
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    timeout_milliseconds := 120000
  );
end;
$$;
revoke execute on function public.reminders_cron_tick() from public, anon, authenticated;

select cron.schedule('reminders-daily', '17 4 * * *', $$select public.reminders_cron_tick()$$);
