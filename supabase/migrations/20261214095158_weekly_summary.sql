-- Competitor features, stage 18 (owner's choice 2026-12-14, "आठवड्याचा हिशोब"): every Monday morning a phone
-- notification with last week's real numbers for the shop: how many people saw the website (stage 16), how many new
-- posts were made, how many were published through the app, and how many new customers were added. Tapping it opens
-- "/dashboard/week", which shows the same numbers from week_summary().
--
-- On by default (profiles.weekly_summary); the owner can turn it off in Settings. It goes only to phones where the
-- owner turned notifications on (push_subscriptions, stage 7), at most once a week per shop (claimed in
-- reminder_deliveries with kind 'weekly_summary' and the end of the week). No credits, no AI: only counts of the
-- shop's own rows.

-- ---------------------------------------------------------------------------
-- Owner's choice: the Monday summary on (default) or off
-- ---------------------------------------------------------------------------

alter table public.profiles add column weekly_summary boolean not null default true;
comment on column public.profiles.weekly_summary is
  'Weekly summary phone notification every Monday (competitor features stage 18). Set only by the owner in Settings.';
grant insert (weekly_summary), update (weekly_summary) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- The weekly summary is recorded like the other reminders (once per shop and week)
-- ---------------------------------------------------------------------------

alter table public.reminder_deliveries drop constraint reminder_deliveries_kind_check;
alter table public.reminder_deliveries add constraint reminder_deliveries_kind_check
  check (kind in ('website', 'free_month', 'trial', 'daily_post', 'weekly_summary'));

-- ---------------------------------------------------------------------------
-- The numbers of one shop between two times (the one definition, used by the page and the notification)
-- ---------------------------------------------------------------------------

-- Security invoker: an owner who calls it sees only their own rows (row level security), so another shop's id gives
-- zeros; called from weekly_summary_due() (security definer) it counts the given shop.
--   has_website     the shop's website has gone public at least once
--   visits          website visits on the India-time days from p_from up to (not including) p_to's day (stage 16)
--   posts_made      posts the owner made in that time; Autopilot drafts count only once the owner approved them
--   posts_published posts published through the app in that time (each post once, whatever the number of accounts)
--   new_customers   customers added to "माझे ग्राहक" in that time
create or replace function public.week_summary(p_business_id uuid, p_from timestamptz, p_to timestamptz)
returns table (has_website boolean, visits integer, posts_made integer, posts_published integer, new_customers integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    exists (select 1 from public.shop_websites w where w.business_id = p_business_id and w.published_at is not null),
    coalesce((
      select sum(v.visits)::integer from public.shop_website_visits v
      where v.business_id = p_business_id
        and v.day >= (p_from at time zone 'Asia/Kolkata')::date
        and v.day < (p_to at time zone 'Asia/Kolkata')::date), 0),
    (select count(*)::integer from public.content_items c
      where c.business_id = p_business_id
        and c.created_at >= p_from and c.created_at < p_to
        and not exists (
          select 1 from public.autopilot_posts a
          where a.content_item_id = c.id and a.status <> 'SCHEDULED')),
    (select count(distinct coalesce(j.content_item_id, j.id))::integer from public.publishing_jobs j
      where j.business_id = p_business_id
        and j.status = 'PUBLISHED'
        and j.published_at >= p_from and j.published_at < p_to),
    (select count(*)::integer from public.whatsapp_contacts k
      where k.business_id = p_business_id
        and k.created_at >= p_from and k.created_at < p_to);
$$;
revoke execute on function public.week_summary(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.week_summary(uuid, timestamptz, timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- Server function (server secret): the shops to send last week's summary to
-- ---------------------------------------------------------------------------

-- Last week = Monday 00:00 to Monday 00:00, India time, before p_now's week. Shops whose owner left the summary on,
-- have at least one notification phone, existed before the week ended and were not sent this week's summary yet.
create or replace function public.weekly_summary_due(p_secret text, p_now timestamptz default now())
returns table (
  business_id uuid,
  owner_id uuid,
  language text,
  week_start timestamptz,
  week_end timestamptz,
  has_website boolean,
  visits integer,
  posts_made integer,
  posts_published integer,
  new_customers integer,
  push jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_week_end timestamptz := date_trunc('week', p_now at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  v_week_start timestamptz := (date_trunc('week', p_now at time zone 'Asia/Kolkata') - interval '7 days') at time zone 'Asia/Kolkata';
begin
  perform public.publishing_assert_server(p_secret);
  return query
  select
    b.id,
    b.owner_id,
    coalesce(p.preferred_language, 'en'),
    v_week_start,
    v_week_end,
    s.has_website,
    s.visits,
    s.posts_made,
    s.posts_published,
    s.new_customers,
    (select jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth_key) order by ps.created_at desc)
      from public.push_subscriptions ps where ps.owner_id = b.owner_id)
  from public.profiles p
  join public.businesses b on b.owner_id = p.user_id
  cross join lateral public.week_summary(b.id, v_week_start, v_week_end) s
  where p.weekly_summary
    and b.created_at < v_week_end
    and exists (select 1 from public.push_subscriptions ps where ps.owner_id = p.user_id)
    and not exists (
      select 1 from public.reminder_deliveries r
      where r.business_id = b.id and r.kind = 'weekly_summary' and r.period_end = v_week_end)
  order by b.id
  limit 5000;
end;
$$;
revoke execute on function public.weekly_summary_due(text, timestamptz) from public;
grant execute on function public.weekly_summary_due(text, timestamptz) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Weekly job (Monday 09:23 India time): asks the app to send, only when some owner can get it
-- ---------------------------------------------------------------------------

create or replace function public.weekly_summary_cron_tick()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  -- A weekly summary only needs remembering for its own week.
  delete from public.reminder_deliveries where kind = 'weekly_summary' and created_at < now() - interval '30 days';
  if not exists (
    select 1 from public.profiles p
    where p.weekly_summary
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
    url := regexp_replace(v_url, '/api/publishing/run$', '/api/reminders/weekly-summary'),
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    timeout_milliseconds := 120000
  );
end;
$$;
revoke execute on function public.weekly_summary_cron_tick() from public, anon, authenticated;

-- India is UTC+05:30: 03:53 UTC on Monday is 09:23 India time on Monday.
select cron.schedule('weekly-summary', '53 3 * * 1', $$select public.weekly_summary_cron_tick()$$);
