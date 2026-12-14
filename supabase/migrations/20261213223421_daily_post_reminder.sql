-- Competitor features, stage 9 (owner's choice 2026-12-13, "रोजची post आठवण"): a daily phone notification at the
-- time the owner picks, saying that today's post is ready (their own saved post) or giving today's idea.
--
-- Off until the owner picks a time in Settings (profiles.daily_post_hour, India-time hour). It goes only to phones
-- where the owner turned notifications on (push_subscriptions, stage 7), at most once a day per shop (claimed in
-- reminder_deliveries with kind 'daily_post' and the India-time day), and not on a day the shop already published
-- a post. An hourly job asks the app to send, only when some owner chose this hour. No credits, no AI: the words
-- come from the owner's own post title or the app's fixed ideas list (lib/ideas/today.ts).

-- ---------------------------------------------------------------------------
-- Owner's choice: the hour (India time) of the daily reminder; null = off (default)
-- ---------------------------------------------------------------------------

alter table public.profiles add column daily_post_hour smallint check (daily_post_hour between 6 and 22);
comment on column public.profiles.daily_post_hour is
  'India-time hour of the daily post reminder notification (DAILY_POST_HOURS in lib/config/daily-post.ts); null = off. Set only by the owner in Settings.';
grant insert (daily_post_hour), update (daily_post_hour) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- The daily reminder is recorded like the renewal reminders (once per shop and India-time day)
-- ---------------------------------------------------------------------------

alter table public.reminder_deliveries drop constraint reminder_deliveries_kind_check;
alter table public.reminder_deliveries add constraint reminder_deliveries_kind_check
  check (kind in ('website', 'free_month', 'trial', 'daily_post'));

-- ---------------------------------------------------------------------------
-- Server function (server secret): the shops to remind this hour
-- ---------------------------------------------------------------------------

-- Shops whose owner chose the current India-time hour, have at least one notification phone, were not reminded
-- today and have not published a post today. With the owner's language, the shop's category (for today's idea),
-- the start of the India-time day (the delivery key) and the title of the post Home shows as today's ready post
-- (same rule as getTodaysReadyPost() in lib/data/home.ts: the newest READY post, else the newest AI draft of the
-- last 14 days; change both together), or null when Home shows today's idea instead.
create or replace function public.daily_post_due(p_secret text, p_now timestamptz default now())
returns table (
  business_id uuid,
  owner_id uuid,
  language text,
  category text,
  day_start timestamptz,
  ready_title text,
  push jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_local timestamp := p_now at time zone 'Asia/Kolkata';
  v_hour integer := extract(hour from v_local)::integer;
  v_day_start timestamptz := date_trunc('day', v_local) at time zone 'Asia/Kolkata';
begin
  perform public.publishing_assert_server(p_secret);
  return query
  select
    b.id,
    b.owner_id,
    coalesce(p.preferred_language, 'en'),
    b.business_category,
    v_day_start,
    (select c.title from public.content_items c
      where c.owner_id = b.owner_id
        and (c.status = 'READY' or (c.status = 'DRAFT' and c.generated_copy is not null and c.updated_at >= p_now - interval '14 days'))
      order by (c.status = 'READY') desc, c.updated_at desc
      limit 1),
    (select jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth_key) order by ps.created_at desc)
      from public.push_subscriptions ps where ps.owner_id = b.owner_id)
  from public.profiles p
  join public.businesses b on b.owner_id = p.user_id
  where p.daily_post_hour = v_hour
    and exists (select 1 from public.push_subscriptions ps where ps.owner_id = p.user_id)
    and not exists (
      select 1 from public.reminder_deliveries r
      where r.business_id = b.id and r.kind = 'daily_post' and r.period_end = v_day_start)
    and not exists (
      select 1 from public.publishing_jobs j
      where j.owner_id = b.owner_id and j.status = 'PUBLISHED' and j.published_at >= v_day_start)
  order by b.id
  limit 5000;
end;
$$;
revoke execute on function public.daily_post_due(text, timestamptz) from public;
grant execute on function public.daily_post_due(text, timestamptz) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Hourly job (at one minute past each India-time hour): asks the app to send, only when some owner chose this hour
-- ---------------------------------------------------------------------------

create or replace function public.daily_post_cron_tick()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
  v_hour integer := extract(hour from (now() at time zone 'Asia/Kolkata'))::integer;
begin
  -- A daily reminder only needs remembering for its own day.
  delete from public.reminder_deliveries where kind = 'daily_post' and created_at < now() - interval '3 days';
  if not exists (
    select 1 from public.profiles p
    where p.daily_post_hour = v_hour
      and exists (select 1 from public.push_subscriptions ps where ps.owner_id = p.user_id)
  ) then
    return;
  end if;
  select s.decrypted_secret into v_url from vault.decrypted_secrets s where s.name = 'publishing_runner_url';
  select s.decrypted_secret into v_secret from vault.decrypted_secrets s where s.name = 'publishing_server_secret';
  if v_url is null or v_secret is null or v_url !~ '^https://' then
    return;
  end if;
  perform net.http_post(
    url := regexp_replace(v_url, '/api/publishing/run$', '/api/reminders/daily-post'),
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    timeout_milliseconds := 120000
  );
end;
$$;
revoke execute on function public.daily_post_cron_tick() from public, anon, authenticated;

-- India is UTC+05:30, so minute 31 UTC is one minute past each India-time hour.
select cron.schedule('daily-post-reminder', '31 * * * *', $$select public.daily_post_cron_tick()$$);
