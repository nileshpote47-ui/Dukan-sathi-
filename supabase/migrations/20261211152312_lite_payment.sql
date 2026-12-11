-- Phase 10, Stage E — the Lite setup payment (₹1,049 once), the yearly DukaanSathi website charge (₹199), and the
-- free Starter month (owner's decisions 2026-12-08 and 2026-12-11).
--
-- * billing_products: one-time products, as data (prices and what they give are never hard-coded).
--     lite-setup      ₹1,049 once: Automatic setup, the website's first year (12 months from the day it first goes
--                     public — owner's decision 2026-12-11), and 1 free Starter month after moving to Pro.
--     website-yearly  ₹199: one more year of the website (from year 2). No custom domain yet (owner's decision
--                     2026-12-11: only <name>.dukaansathi.co.in for now), so the yearly payment is ₹199 alone.
-- * billing_orders: paid one-time orders. Written ONLY by billing_process_webhook() (signed webhook, Vault secret),
--   like subscriptions and payments. A paid lite-setup order sets the shop's setup path to AUTOMATIC; a paid
--   website-yearly order extends the website's paid year and reopens a closed website.
-- * shop_websites.paid_until: the end of the paid website year. Set when the website first goes public; after it the
--   website is closed for visitors (public_shop_website() reports CLOSED, no shop details) until the next payment.
-- * The free Starter month (new owner-approved exception to the billing rule, 2026-12-08): it starts when the owner
--   moves to Pro, not at payment, so it cannot come from the payment webhook. It is granted ONLY by
--   billing_grant_free_month(), which is server-only (it needs the server secret, like the publishing and autopilot
--   functions; the app has no service-role key) and re-checks everything: a paid lite-setup order, the Automatic
--   setup really complete from saved proof, the shop on the Free plan (owner's decision 2026-12-11), never granted
--   before. It writes a subscription with a clear start and end (provider 'free_month', nothing is ever charged) and
--   an audit row (billing_free_months). At the end the shop is on the Free plan again; there is no automatic charge.
-- Lists must match lib/config/billing.ts (tests/unit/config-sync.test.ts).

-- ---------------------------------------------------------------------------
-- One-time products (reference data)
-- ---------------------------------------------------------------------------

create table public.billing_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('lite-setup', 'website-yearly')),
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 300),
  -- Smallest currency unit (paise). The server always reads prices from here, never from a client.
  price_paise integer not null check (price_paise > 0),
  currency text not null default 'INR' check (currency in ('INR')),
  is_price_final boolean not null default false,
  is_active boolean not null default true,
  -- A plan given free of charge after the owner moves to Pro (lite-setup: Starter for 1 month).
  free_plan_slug text references public.billing_plans (slug),
  free_plan_months integer not null default 0 check (free_plan_months between 0 and 12),
  -- Months of the one-page website this product pays for.
  website_months integer not null default 0 check (website_months between 0 and 36),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint billing_products_free_plan_check check ((free_plan_slug is null) = (free_plan_months = 0))
);

comment on table public.billing_products is 'One-time products (Lite setup fee, yearly website charge). Prices are data. Managed by migrations only.';

create index billing_products_free_plan_idx on public.billing_products (free_plan_slug);

create trigger billing_products_set_updated_at
  before update on public.billing_products
  for each row execute function public.set_updated_at();

insert into public.billing_products (slug, name, description, price_paise, is_price_final, free_plan_slug, free_plan_months, website_months, sort_order) values
  ('lite-setup', 'Automatic setup', 'DukaanSathi sets your shop up online: the one-page website (first year included), every step we can do, help with the rest, and 1 free Starter month.', 104900, true, 'starter', 1, 12, 10),
  ('website-yearly', 'DukaanSathi website charge', 'One more year of your one-page website: hosting, reminders and help.', 19900, true, null, 0, 12, 20);

revoke all on public.billing_products from anon, authenticated;
grant select on public.billing_products to anon, authenticated;

alter table public.billing_products enable row level security;

create policy "Anyone can view active products"
  on public.billing_products for select to anon, authenticated
  using (is_active);

-- ---------------------------------------------------------------------------
-- Paid one-time orders (written only by the signed webhook)
-- ---------------------------------------------------------------------------

create table public.billing_orders (
  id uuid primary key default gen_random_uuid(),
  -- Kept for the record even if the business is later deleted.
  business_id uuid references public.businesses (id) on delete set null,
  owner_id uuid references auth.users (id) on delete set null,
  product_id uuid not null references public.billing_products (id),
  provider text not null check (provider in ('razorpay', 'mock')),
  provider_order_id text not null check (char_length(provider_order_id) between 1 and 100),
  provider_payment_id text check (char_length(provider_payment_id) <= 100),
  amount_paise integer not null check (amount_paise > 0),
  currency text not null check (char_length(currency) = 3),
  status text not null default 'PAID' check (status in ('PAID')),
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint billing_orders_provider_order_key unique (provider, provider_order_id)
);

comment on table public.billing_orders is 'Paid one-time orders (Lite setup, yearly website charge). Written only by billing_process_webhook().';

create index billing_orders_business_idx on public.billing_orders (business_id, paid_at);
create index billing_orders_owner_idx on public.billing_orders (owner_id, paid_at desc);
create index billing_orders_product_idx on public.billing_orders (product_id);

revoke all on public.billing_orders from anon, authenticated;
grant select on public.billing_orders to authenticated;

alter table public.billing_orders enable row level security;

create policy "Owners can view their orders"
  on public.billing_orders for select to authenticated
  using ((select auth.uid()) = owner_id);

-- Payment history shows one-time payments too.
alter table public.billing_payments drop constraint billing_payments_payment_type_check;
alter table public.billing_payments add constraint billing_payments_payment_type_check
  check (payment_type in ('SUBSCRIPTION', 'ONE_TIME'));
alter table public.billing_payments
  add column order_id uuid references public.billing_orders (id) on delete set null,
  add column product_id uuid references public.billing_products (id);
create index billing_payments_order_idx on public.billing_payments (order_id);
create index billing_payments_product_idx on public.billing_payments (product_id);

-- ---------------------------------------------------------------------------
-- The free Starter month
-- ---------------------------------------------------------------------------

alter table public.business_subscriptions drop constraint business_subscriptions_provider_check;
alter table public.business_subscriptions add constraint business_subscriptions_provider_check
  check (provider in ('razorpay', 'mock', 'complimentary', 'free_month'));

-- Audit: one row per shop that got the free month (at most once per shop, once per paid order).
create table public.billing_free_months (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  order_id uuid not null unique references public.billing_orders (id),
  subscription_id uuid not null references public.business_subscriptions (id) on delete cascade,
  plan_id uuid not null references public.billing_plans (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  granted_at timestamptz not null default now()
);

comment on table public.billing_free_months is 'The free Starter month given after an Automatic setup (Stage E). Written only by billing_grant_free_month().';

create index billing_free_months_owner_idx on public.billing_free_months (owner_id);
create index billing_free_months_subscription_idx on public.billing_free_months (subscription_id);
create index billing_free_months_plan_idx on public.billing_free_months (plan_id);

revoke all on public.billing_free_months from anon, authenticated;
grant select on public.billing_free_months to authenticated;

alter table public.billing_free_months enable row level security;

create policy "Owners can view their free month"
  on public.billing_free_months for select to authenticated
  using ((select auth.uid()) = owner_id);

-- A free month ends exactly at its end: the extra day is only for paid renewals (time for the provider's webhook).
create or replace function public.billing_entitling_subscription(p_business_id uuid)
returns public.business_subscriptions
language sql
stable
security definer
set search_path = ''
as $$
  select s.*
  from public.business_subscriptions s
  where s.business_id = p_business_id
    and s.status = 'ACTIVE'
    and s.current_period_end is not null
    and now() < s.current_period_end + case when s.provider = 'free_month' then interval '0' else interval '1 day' end
  order by s.current_period_start desc nulls last, s.created_at desc
  limit 1
$$;

revoke execute on function public.billing_entitling_subscription(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Website: the paid year
-- ---------------------------------------------------------------------------

alter table public.shop_websites add column paid_until timestamptz;
comment on column public.shop_websites.paid_until is 'End of the paid website year. Set when the website first goes public; after it visitors see "closed" until the next yearly payment. Written only by the server (trigger, signed webhook).';

-- Owners may not close or reopen a website (the server does that), going public needs an approved snapshot and the
-- Automatic setup path, and a website whose paid year is over must be renewed first. The paid year starts the first
-- time the website goes public (owner's decision 2026-12-11).
create or replace function public.shop_websites_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_months integer;
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'UPDATE' and old.status = 'CLOSED' then
      raise exception 'website:closed' using errcode = '42501';
    end if;
    if new.status = 'CLOSED' then
      raise exception 'website:closed' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and new.paid_until is distinct from old.paid_until then
      raise exception 'website:paid_until' using errcode = '42501';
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
      if new.paid_until is not null and new.paid_until <= now() then
        raise exception 'website:renew' using errcode = '42501';
      end if;
    end if;
  end if;
  if new.status = 'PUBLISHED' and new.paid_until is null then
    select max(p.website_months) into v_months
      from public.billing_orders o
      join public.billing_products p on p.id = o.product_id
     where o.business_id = new.business_id and o.status = 'PAID' and p.slug = 'lite-setup';
    new.paid_until := now() + make_interval(months => coalesce(nullif(v_months, 0), 12));
  end if;
  return new;
end;
$$;

revoke execute on function public.shop_websites_guard() from public, anon, authenticated;

-- What visitors may see: the approved snapshot of a PUBLISHED website within its paid year; for a closed one (closed
-- by the server, or its paid year is over) only that it is closed (no shop details); nothing for drafts or unknown names.
create or replace function public.public_shop_website(p_slug text)
returns table (status text, template text, snapshot jsonb, published_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with w as (
    select x.*, (x.status = 'PUBLISHED' and (x.paid_until is null or x.paid_until > now())) as open
      from public.shop_websites x
     where x.slug = lower(trim(p_slug))
       and x.status in ('PUBLISHED', 'CLOSED')
     limit 1
  )
  select case when w.open then 'PUBLISHED' else 'CLOSED' end,
         case when w.open then w.template end,
         case when w.open then w.snapshot end,
         case when w.open then w.published_at end
    from w;
$$;

revoke execute on function public.public_shop_website(text) from public;
grant execute on function public.public_shop_website(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Webhook: paid one-time orders
-- ---------------------------------------------------------------------------

-- Apply one verified order event (Razorpay "order.paid"). The order's notes were written by our server when it
-- created the order (business, owner, product, price) and come back signed by the provider.
create or replace function public.billing_apply_order_event(p_provider text, p_event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order jsonb := p_event #> '{payload,order,entity}';
  v_pay jsonb := p_event #> '{payload,payment,entity}';
  v_notes jsonb;
  v_business uuid;
  v_owner uuid;
  v_product public.billing_products;
  v_amount integer;
  v_order_id uuid;
  v_at timestamptz := to_timestamp(coalesce((p_event ->> 'created_at')::bigint, extract(epoch from now())::bigint));
begin
  if coalesce(p_event ->> 'event', '') <> 'order.paid' then
    return jsonb_build_object('result', 'ignored', 'reason', 'event not used');
  end if;
  if v_order is null or coalesce(v_order ->> 'id', '') = '' or coalesce(v_order ->> 'status', '') <> 'paid' then
    return jsonb_build_object('result', 'ignored', 'reason', 'order not paid');
  end if;
  v_notes := case when jsonb_typeof(v_order -> 'notes') = 'object' then v_order -> 'notes' else '{}'::jsonb end;
  begin
    v_business := (v_notes ->> 'business_id')::uuid;
    v_owner := (v_notes ->> 'owner_id')::uuid;
    v_amount := (v_order ->> 'amount')::integer;
  exception when others then
    return jsonb_build_object('result', 'ignored', 'reason', 'order notes not ours');
  end;
  select * into v_product from public.billing_products where slug = v_notes ->> 'product_slug';
  if v_product.id is null then
    return jsonb_build_object('result', 'ignored', 'reason', 'unknown product');
  end if;
  if v_business is null or not exists (select 1 from public.businesses b where b.id = v_business and b.owner_id = v_owner) then
    return jsonb_build_object('result', 'ignored', 'reason', 'unknown business');
  end if;
  -- The amount must be exactly the price our server asked for, fully paid, in the product's currency.
  if v_amount is null or v_amount <= 0
     or coalesce((v_order ->> 'amount_paid')::integer, 0) < v_amount
     or upper(coalesce(v_order ->> 'currency', '')) <> v_product.currency
     or v_amount::text is distinct from (v_notes ->> 'price_paise') then
    return jsonb_build_object('result', 'ignored', 'reason', 'amount mismatch', 'business_id', v_business);
  end if;

  insert into public.billing_orders (business_id, owner_id, product_id, provider, provider_order_id, provider_payment_id, amount_paise, currency, paid_at)
  values (v_business, v_owner, v_product.id, p_provider, left(v_order ->> 'id', 100), left(v_pay ->> 'id', 100), v_amount, v_product.currency, v_at)
  on conflict (provider, provider_order_id) do nothing
  returning id into v_order_id;
  if v_order_id is null then
    -- Already applied (a second delivery under another event id): never apply twice.
    return jsonb_build_object('result', 'processed', 'business_id', v_business, 'note', 'order already recorded');
  end if;

  if coalesce(v_pay ->> 'id', '') <> '' then
    insert into public.billing_payments (business_id, owner_id, order_id, product_id, provider, provider_payment_id, provider_order_id,
                                         amount_paise, currency, status, payment_type, paid_at)
    values (v_business, v_owner, v_order_id, v_product.id, p_provider, left(v_pay ->> 'id', 100), left(v_order ->> 'id', 100),
            v_amount, v_product.currency, 'CAPTURED', 'ONE_TIME', v_at)
    on conflict (provider, provider_payment_id) do update
      set order_id = excluded.order_id, product_id = excluded.product_id, payment_type = 'ONE_TIME', status = 'CAPTURED',
          paid_at = coalesce(public.billing_payments.paid_at, excluded.paid_at);
  end if;

  if v_product.slug = 'lite-setup' then
    -- Automatic setup (the only writer of AUTOMATIC; owners can choose only MANUAL).
    insert into public.business_setup (business_id, owner_id, setup_path)
    values (v_business, v_owner, 'AUTOMATIC')
    on conflict (business_id) do update set setup_path = 'AUTOMATIC';
  elsif v_product.slug = 'website-yearly' then
    -- One more year from the end of the paid year (or from today if it already ended); a closed website reopens.
    update public.shop_websites w
       set paid_until = greatest(coalesce(w.paid_until, now()), now()) + make_interval(months => v_product.website_months),
           status = case when w.status = 'CLOSED' and w.snapshot is not null and w.approved_at is not null and w.published_at is not null
                         then 'PUBLISHED' else w.status end
     where w.business_id = v_business;
  end if;

  return jsonb_build_object('result', 'processed', 'business_id', v_business, 'product', v_product.slug);
end;
$$;

revoke execute on function public.billing_apply_order_event(text, jsonb) from public, anon, authenticated;

-- Verify and apply one provider webhook (subscriptions and, from Stage E, one-time orders). Signature checked with
-- the secret stored in Vault as '<provider>_webhook_secret'. Idempotent by provider event id.
create or replace function public.billing_process_webhook(p_provider text, p_event_id text, p_body text, p_signature text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
  v_event jsonb;
  v_type text;
  v_log_id uuid;
  v_result jsonb;
begin
  if p_provider not in ('razorpay', 'mock') then
    return jsonb_build_object('result', 'invalid_provider');
  end if;
  select ds.decrypted_secret into v_secret from vault.decrypted_secrets ds where ds.name = p_provider || '_webhook_secret' limit 1;
  if v_secret is null or v_secret = '' then
    return jsonb_build_object('result', 'not_configured');
  end if;
  if p_body is null or p_signature is null
    or encode(extensions.hmac(convert_to(p_body, 'UTF8'), convert_to(v_secret, 'UTF8'), 'sha256'), 'hex') <> lower(p_signature) then
    return jsonb_build_object('result', 'invalid_signature');
  end if;
  if p_event_id is null or char_length(p_event_id) not between 1 and 100 then
    return jsonb_build_object('result', 'invalid_event');
  end if;

  begin
    v_event := p_body::jsonb;
  exception when others then
    return jsonb_build_object('result', 'invalid_event');
  end;
  v_type := left(v_event ->> 'event', 100);

  insert into public.billing_webhook_events (provider, provider_event_id, event_type, status, provider_subscription_id)
  values (p_provider, p_event_id, v_type, 'RECEIVED', left(coalesce(v_event #>> '{payload,subscription,entity,id}', v_event #>> '{payload,order,entity,id}'), 100))
  on conflict (provider, provider_event_id) do update
    set attempts = public.billing_webhook_events.attempts + 1, status = 'RECEIVED', error = null
    where public.billing_webhook_events.status = 'FAILED'
  returning id into v_log_id;
  if v_log_id is null then
    return jsonb_build_object('result', 'duplicate');
  end if;

  begin
    if v_type like 'subscription.%' then
      v_result := public.billing_apply_subscription_event(p_provider, v_event);
    elsif v_type like 'order.%' then
      v_result := public.billing_apply_order_event(p_provider, v_event);
    else
      v_result := jsonb_build_object('result', 'ignored', 'reason', 'event not used');
    end if;
    update public.billing_webhook_events set
      status = case when v_result ->> 'result' = 'processed' then 'PROCESSED' else 'IGNORED' end,
      business_id = nullif(v_result ->> 'business_id', '')::uuid,
      error = left(coalesce(v_result ->> 'reason', v_result ->> 'note'), 500),
      processed_at = now()
    where id = v_log_id;
    return v_result;
  exception when others then
    update public.billing_webhook_events set status = 'FAILED', error = left(sqlerrm, 500), processed_at = now() where id = v_log_id;
    return jsonb_build_object('result', 'failed');
  end;
end;
$$;

revoke execute on function public.billing_process_webhook(text, text, text, text) from public;
grant execute on function public.billing_process_webhook(text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Granting the free Starter month (server-only)
-- ---------------------------------------------------------------------------

-- Called by the server when the owner moves to Pro after an Automatic setup (lib/services/setup.ts, finishSetup()),
-- with the signed-in owner's session and the server secret. Returns {"granted": true, "ends_at": ...} or
-- {"granted": false, "reason": "already" | "no_order" | "setup" | "paid_plan"}.
create or replace function public.billing_grant_free_month(p_secret text, p_business_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_order record;
  v_plan uuid;
  v_start timestamptz := now();
  v_end timestamptz;
  v_sub uuid;
begin
  perform public.publishing_assert_server(p_secret);
  if v_uid is null or not exists (select 1 from public.businesses b where b.id = p_business_id and b.owner_id = v_uid) then
    raise exception 'billing:forbidden' using errcode = '42501';
  end if;
  if exists (select 1 from public.billing_free_months f where f.business_id = p_business_id) then
    return jsonb_build_object('granted', false, 'reason', 'already');
  end if;

  select o.id, p.free_plan_slug, p.free_plan_months into v_order
    from public.billing_orders o
    join public.billing_products p on p.id = o.product_id
   where o.business_id = p_business_id and o.status = 'PAID' and p.slug = 'lite-setup' and p.free_plan_months > 0
     and not exists (select 1 from public.billing_free_months f where f.order_id = o.id)
   order by o.paid_at
   limit 1;
  if v_order.id is null then
    return jsonb_build_object('granted', false, 'reason', 'no_order');
  end if;

  -- The Automatic setup is really complete, from saved proof (mirrors summarizeSetup(); the server also checked the
  -- required profile answers): website online within its paid year, the Google Maps link, Facebook and Instagram
  -- connected, the Google review link.
  if not exists (select 1 from public.business_setup s
                  where s.business_id = p_business_id and s.setup_path = 'AUTOMATIC' and s.google_review_url is not null)
     or not exists (select 1 from public.shop_websites w
                     where w.business_id = p_business_id and w.status = 'PUBLISHED' and (w.paid_until is null or w.paid_until > now()))
     or not exists (select 1 from public.businesses b where b.id = p_business_id and b.google_business_url is not null)
     or not exists (select 1 from public.social_accounts a where a.business_id = p_business_id and a.channel = 'FACEBOOK' and a.status = 'CONNECTED')
     or not exists (select 1 from public.social_accounts a where a.business_id = p_business_id and a.channel = 'INSTAGRAM' and a.status = 'CONNECTED') then
    return jsonb_build_object('granted', false, 'reason', 'setup');
  end if;

  -- Only for shops on the Free plan (owner's decision 2026-12-11); a paid or complimentary plan keeps going as it is.
  if (select s.id from public.billing_entitling_subscription(p_business_id) s) is not null then
    return jsonb_build_object('granted', false, 'reason', 'paid_plan');
  end if;

  select id into v_plan from public.billing_plans where slug = v_order.free_plan_slug;
  if v_plan is null then
    return jsonb_build_object('granted', false, 'reason', 'no_order');
  end if;
  v_end := v_start + make_interval(months => v_order.free_plan_months);

  insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id,
                                             current_period_start, current_period_end, cancel_at_period_end, last_event_at)
  values (p_business_id, v_uid, v_plan, 'ACTIVE', 'free_month', 'free_month_' || v_order.id, v_start, v_end, true, v_start)
  returning id into v_sub;
  insert into public.billing_free_months (business_id, owner_id, order_id, subscription_id, plan_id, starts_at, ends_at)
  values (p_business_id, v_uid, v_order.id, v_sub, v_plan, v_start, v_end);

  return jsonb_build_object('granted', true, 'ends_at', v_end);
exception when unique_violation then
  return jsonb_build_object('granted', false, 'reason', 'already');
end;
$$;

-- Server-only: it needs the server secret (no client can call it usefully) and checks the signed-in owner.
revoke execute on function public.billing_grant_free_month(text, uuid) from public, anon;
grant execute on function public.billing_grant_free_month(text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Team view: shops that paid for Automatic setup (so the team can help with the rest)
-- ---------------------------------------------------------------------------

create or replace function public.admin_automatic_setups(p_limit integer, p_offset integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  perform public.admin_authorize('ADMIN_VIEW_BUSINESSES', null, null, jsonb_build_object('view', 'automatic_setups', 'offset', v_offset));
  return jsonb_build_object(
    'total', (select count(*) from public.business_setup where setup_path = 'AUTOMATIC'),
    'rows', coalesce((
      select jsonb_agg(r order by r ->> 'paid_at' desc nulls last)
        from (
          select jsonb_build_object(
                   'business_id', b.id,
                   'business', b.business_name,
                   'phone', coalesce(b.phone, b.whatsapp_number),
                   'paid_at', (select min(o.paid_at) from public.billing_orders o join public.billing_products p on p.id = o.product_id
                                where o.business_id = b.id and p.slug = 'lite-setup'),
                   'website', w.status,
                   'website_paid_until', w.paid_until,
                   'google_maps', b.google_business_url is not null,
                   'google_sent', s.google_submitted_at is not null,
                   'facebook', exists (select 1 from public.social_accounts a where a.business_id = b.id and a.channel = 'FACEBOOK' and a.status = 'CONNECTED'),
                   'instagram', exists (select 1 from public.social_accounts a where a.business_id = b.id and a.channel = 'INSTAGRAM' and a.status = 'CONNECTED'),
                   'review_link', s.google_review_url is not null,
                   'finished_at', s.completed_at,
                   'free_month_ends', (select f.ends_at from public.billing_free_months f where f.business_id = b.id)
                 ) as r
            from public.business_setup s
            join public.businesses b on b.id = s.business_id
            left join public.shop_websites w on w.business_id = b.id
           where s.setup_path = 'AUTOMATIC'
           order by s.path_chosen_at desc nulls last
           limit v_limit offset v_offset
        ) x
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.admin_automatic_setups(integer, integer) from public, anon;
grant execute on function public.admin_automatic_setups(integer, integer) to authenticated;
