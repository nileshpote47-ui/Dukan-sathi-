-- Phase 10, Stage D — setup journey, one-page website, Review QR, AI "मला समजलं नाही, विचारा" counter.
--
-- * billing_plans.max_accounts_per_channel: Free may connect one Facebook Page AND one Instagram account (owner's
--   decision 2026-12-11), so a Manual-setup shop on Free can finish both setup steps. Plan data, not code.
-- * business_setup: one row per shop. The chosen setup path (owners may choose only MANUAL; AUTOMATIC is written
--   only by the payment flow of Stage E), steps the owner put off ("नंतर करतो"), "sent to Google for checking",
--   the Google review link (for the Review QR) and when the owner saw "सगळं तयार!". Statuses are COMPUTED on the
--   server from real state (lib/setup/status.ts); nothing here says a step is done.
-- * shop_websites: the one-page website. The public page reads ONLY the owner-approved snapshot through
--   public_shop_website(), never the private businesses row. Going public needs the Automatic path (owner's
--   decision 2026-12-11). CLOSED is set only by the server (yearly renewal, Stage E).
-- * shop-websites storage bucket: public copies of the pictures the owner approved for the website, re-encoded on
--   the server (no photo metadata), under <owner_id>/.
-- * setup_questions: one row per AI answer asked for, so the limits (10 per shop per IST day, 3 per minute) can be
--   counted. No question text is stored.
-- Lists must match lib/config/setup.ts and lib/config/website.ts (tests/unit/config-sync.test.ts).

-- ---------------------------------------------------------------------------
-- Plans: accounts per channel
-- ---------------------------------------------------------------------------

alter table public.billing_plans
  add column max_accounts_per_channel integer
    check (max_accounts_per_channel is null or max_accounts_per_channel between 1 and 50);

comment on column public.billing_plans.max_accounts_per_channel is 'How many accounts of one channel may be connected at once (null = no per-channel limit).';

update public.billing_plans set max_connected_accounts = 2, max_accounts_per_channel = 1 where slug = 'free';

-- ---------------------------------------------------------------------------
-- business_setup
-- ---------------------------------------------------------------------------

create table public.business_setup (
  business_id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  setup_path text check (setup_path in ('MANUAL', 'AUTOMATIC')),
  path_chosen_at timestamptz,
  later_steps text[] not null default '{}'
    check (later_steps <@ array['WEBSITE', 'GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR']::text[]),
  google_submitted_at timestamptz,
  google_review_url text check (google_review_url is null or (char_length(google_review_url) <= 300 and google_review_url ~ '^https://')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint business_setup_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade
);

comment on table public.business_setup is 'Setup journey of a shop (Phase 10, Stage D). Statuses are computed on the server from real state.';
comment on column public.business_setup.setup_path is 'MANUAL (chosen by the owner) or AUTOMATIC (written only after the Lite fee is paid, Stage E).';
comment on column public.business_setup.later_steps is 'Steps the owner chose "नंतर करतो" for. Later never counts as done.';
comment on column public.business_setup.google_submitted_at is 'The owner says the Google profile was sent for Google''s check ("Google तपासत आहे").';
comment on column public.business_setup.completed_at is 'When the owner saw "सगळं तयार!". Setup complete itself is computed, never stored.';

create index business_setup_owner_idx on public.business_setup (owner_id);

create trigger business_setup_set_updated_at
  before update on public.business_setup
  for each row execute function public.set_updated_at();

-- Owners may choose only MANUAL, and never change a path away from AUTOMATIC. The payment flow (Stage E, a
-- security-definer function running as its owner) is the only writer of AUTOMATIC.
create or replace function public.business_setup_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_old text := case when tg_op = 'UPDATE' then old.setup_path end;
begin
  if new.setup_path is distinct from v_old then
    if current_user in ('authenticated', 'anon')
       and (new.setup_path is distinct from 'MANUAL' or v_old = 'AUTOMATIC') then
      raise exception 'setup:path' using errcode = '42501';
    end if;
    new.path_chosen_at := now();
  end if;
  return new;
end;
$$;

revoke execute on function public.business_setup_guard() from public, anon, authenticated;

create trigger business_setup_guard
  before insert or update on public.business_setup
  for each row execute function public.business_setup_guard();

revoke all on public.business_setup from anon, authenticated;
grant select on public.business_setup to authenticated;
grant insert (business_id, setup_path, later_steps, google_submitted_at, google_review_url, completed_at) on public.business_setup to authenticated;
grant update (setup_path, later_steps, google_submitted_at, google_review_url, completed_at) on public.business_setup to authenticated;

alter table public.business_setup enable row level security;

create policy "Owners can view their setup"
  on public.business_setup for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners can start their setup"
  on public.business_setup for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners can change their setup"
  on public.business_setup for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- ---------------------------------------------------------------------------
-- shop_websites
-- ---------------------------------------------------------------------------

-- Names that can never be a shop's address (<slug>.dukaansathi.co.in). Mirrors RESERVED_SITE_SLUGS.
create or replace function public.is_reserved_site_slug(p_slug text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_slug = any (array[
    'www', 'dashboard', 'app', 'api', 'admin', 'auth', 'login', 'signup', 'account', 'mail', 'email', 'smtp', 'imap',
    'pop', 'ftp', 'ns1', 'ns2', 'dns', 'cdn', 'static', 'assets', 'media', 'images', 'files', 'blog', 'help', 'support',
    'status', 'docs', 'dev', 'staging', 'test', 'preview', 'demo', 'shop', 'shops', 'site', 'sites', 'store', 'pay',
    'payment', 'payments', 'billing', 'dukaansathi', 'dukaan', 'dukan', 'sathi', 'official', 'secure', 'security'
  ]::text[]);
$$;

create table public.shop_websites (
  business_id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  slug text not null
    check (char_length(slug) between 3 and 40
           and slug ~ '^[a-z0-9][a-z0-9-]*[a-z0-9]$'
           and slug !~ '--'
           and not public.is_reserved_site_slug(slug)),
  template text not null default 'classic' check (template in ('classic', 'bright')),
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PUBLISHED', 'CLOSED')),
  snapshot jsonb check (snapshot is null or (jsonb_typeof(snapshot) = 'object' and octet_length(snapshot::text) <= 65536)),
  approved_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint shop_websites_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade,
  constraint shop_websites_published_has_snapshot
    check (status = 'DRAFT' or (snapshot is not null and approved_at is not null and published_at is not null))
);

comment on table public.shop_websites is 'One-page website of a shop. Visitors see only the owner-approved snapshot (public_shop_website()).';
comment on column public.shop_websites.snapshot is 'What the owner approved in the preview: built on the server from the owner''s own profile. Shown to visitors.';

create unique index shop_websites_slug_key on public.shop_websites (slug);
create index shop_websites_owner_idx on public.shop_websites (owner_id);

create trigger shop_websites_set_updated_at
  before update on public.shop_websites
  for each row execute function public.set_updated_at();

-- Owners may not close or reopen a website (the server does that, Stage E), and going public needs an approved
-- snapshot and the Automatic setup path (owner's decision 2026-12-11).
create or replace function public.shop_websites_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'UPDATE' and old.status = 'CLOSED' then
      raise exception 'website:closed' using errcode = '42501';
    end if;
    if new.status = 'CLOSED' then
      raise exception 'website:closed' using errcode = '42501';
    end if;
    if new.status = 'PUBLISHED'
       and (tg_op = 'INSERT' or old.status <> 'PUBLISHED'
            or new.snapshot is distinct from old.snapshot or new.slug is distinct from old.slug) then
      if not exists (
        select 1 from public.business_setup s
         where s.business_id = new.business_id and s.setup_path = 'AUTOMATIC'
      ) then
        raise exception 'website:automatic_only' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.shop_websites_guard() from public, anon, authenticated;

create trigger shop_websites_guard
  before insert or update on public.shop_websites
  for each row execute function public.shop_websites_guard();

revoke all on public.shop_websites from anon, authenticated;
grant select, delete on public.shop_websites to authenticated;
grant insert (business_id, slug, template, status, snapshot, approved_at, published_at) on public.shop_websites to authenticated;
grant update (slug, template, status, snapshot, approved_at, published_at) on public.shop_websites to authenticated;

alter table public.shop_websites enable row level security;

create policy "Owners can view their website"
  on public.shop_websites for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners can start their website"
  on public.shop_websites for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners can change their website"
  on public.shop_websites for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners can delete their draft website"
  on public.shop_websites for delete to authenticated
  using ((select auth.uid()) = owner_id and status = 'DRAFT');

-- What visitors may see of a website: the approved snapshot of a PUBLISHED one; for a CLOSED one only that it is
-- closed (no shop details); nothing for drafts or unknown names.
create or replace function public.public_shop_website(p_slug text)
returns table (status text, template text, snapshot jsonb, published_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select w.status,
         case when w.status = 'PUBLISHED' then w.template end,
         case when w.status = 'PUBLISHED' then w.snapshot end,
         case when w.status = 'PUBLISHED' then w.published_at end
    from public.shop_websites w
   where w.slug = lower(trim(p_slug))
     and w.status in ('PUBLISHED', 'CLOSED')
   limit 1;
$$;

revoke execute on function public.public_shop_website(text) from public;
grant execute on function public.public_shop_website(text) to anon, authenticated;

-- Is a website address free? (Owners only; says nothing about whose it is.)
create or replace function public.shop_website_slug_free(p_slug text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'website:unauthenticated' using errcode = '42501';
  end if;
  return not public.is_reserved_site_slug(lower(trim(p_slug)))
     and not exists (
       select 1 from public.shop_websites w
        where w.slug = lower(trim(p_slug)) and w.owner_id <> auth.uid()
     );
end;
$$;

revoke execute on function public.shop_website_slug_free(text) from public, anon;
grant execute on function public.shop_website_slug_free(text) to authenticated;

-- Public pictures of approved websites: <owner_id>/<file>.webp, written by the owner's server request only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shop-websites', 'shop-websites', true, 2097152, array['image/webp'])
on conflict (id) do nothing;

create policy "Owners can see their website pictures"
  on storage.objects for select to authenticated
  using (bucket_id = 'shop-websites' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners can add their website pictures"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'shop-websites' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners can remove their website pictures"
  on storage.objects for delete to authenticated
  using (bucket_id = 'shop-websites' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- setup_questions: AI answers asked for ("मला समजलं नाही, विचारा")
-- ---------------------------------------------------------------------------

create table public.setup_questions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  step text not null check (step in ('WEBSITE', 'GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR', 'GENERAL')),
  asked_at timestamptz not null default now(),

  constraint setup_questions_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade
);

comment on table public.setup_questions is 'One row per AI setup answer asked for, to count the limits. No question text is stored. Written only by setup_question_begin().';

create index setup_questions_business_idx on public.setup_questions (business_id, asked_at);
create index setup_questions_owner_idx on public.setup_questions (owner_id);

revoke all on public.setup_questions from anon, authenticated;
grant select on public.setup_questions to authenticated;

alter table public.setup_questions enable row level security;

create policy "Owners can view their setup questions"
  on public.setup_questions for select to authenticated
  using ((select auth.uid()) = owner_id);

-- Counts one AI answer for the signed-in owner's shop if it is within the limits (per IST day and per minute).
-- Returns {"ok": true, "id": ..., "remaining": n} or {"ok": false, "reason": "day" | "minute", "remaining": n}.
create or replace function public.setup_question_begin(p_step text, p_day_limit integer, p_minute_limit integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_day_start timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata')) at time zone 'Asia/Kolkata';
  v_today integer;
  v_minute integer;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'setup_question:unauthenticated' using errcode = '42501';
  end if;
  if p_step is null or p_step not in ('WEBSITE', 'GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR', 'GENERAL')
     or p_day_limit is null or p_day_limit not between 1 and 100
     or p_minute_limit is null or p_minute_limit not between 1 and 20 then
    raise exception 'setup_question:invalid' using errcode = '22023';
  end if;

  select id into v_business from public.businesses where owner_id = v_uid;
  if v_business is null then
    raise exception 'setup_question:no_business' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('setup_questions:' || v_business::text));

  -- Keep the table small: rows older than two days are no longer counted.
  delete from public.setup_questions where business_id = v_business and asked_at < now() - interval '2 days';

  select count(*) into v_today from public.setup_questions where business_id = v_business and asked_at >= v_day_start;
  select count(*) into v_minute from public.setup_questions where business_id = v_business and asked_at > now() - interval '1 minute';

  if v_today >= p_day_limit then
    return jsonb_build_object('ok', false, 'reason', 'day', 'remaining', 0);
  end if;
  if v_minute >= p_minute_limit then
    return jsonb_build_object('ok', false, 'reason', 'minute', 'remaining', p_day_limit - v_today);
  end if;

  insert into public.setup_questions (business_id, owner_id, step) values (v_business, v_uid, p_step) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'remaining', p_day_limit - v_today - 1);
end;
$$;

revoke execute on function public.setup_question_begin(text, integer, integer) from public, anon;
grant execute on function public.setup_question_begin(text, integer, integer) to authenticated;

-- Gives the answer back when the AI could not answer (so a failure does not use up a question).
create or replace function public.setup_question_release(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.setup_questions
   where id = p_id and owner_id = auth.uid() and asked_at > now() - interval '10 minutes';
$$;

revoke execute on function public.setup_question_release(uuid) from public, anon;
grant execute on function public.setup_question_release(uuid) to authenticated;
