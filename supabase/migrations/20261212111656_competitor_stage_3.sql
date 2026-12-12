-- Competitor features stage 3 (owner's decisions, 2026-12-12).
--
-- 1. The shop's UPI ID (businesses.upi_id), saved by the owner, used only to draw a "scan and pay" picture in the
--    owner's browser. The app never takes, holds or checks payments.
-- 2. Referral ("मित्र दुकानदाराला सांगा"): every shop gets a short code. A new shop can say who told it about
--    DukaanSathi until it pays the Lite setup. When that shop's Lite setup is paid (signed "order.paid", only in
--    billing_apply_order_event()), the shop that told it gets bonus AI post credits: the amount, the yearly limit and
--    the month rule are data (referral_rules: 20 credits, at most 5 rewards per calendar year in India time, credits
--    for this month, or for next month when the payment falls in the last 10 days of the month).
--    Owners cannot write codes, referrals or credits themselves: only the security definer functions below.
-- 3. A free trial's end keeps the referral bonus (billing_settle_trial()).

-- ---------------------------------------------------------------------------
-- 1. UPI ID
-- ---------------------------------------------------------------------------
alter table public.businesses
  add column upi_id text
  constraint businesses_upi_id_format check (
    upi_id is null or (char_length(upi_id) <= 100 and upi_id ~ '^[a-z0-9][a-z0-9._-]{1,63}@[a-z][a-z0-9]{1,31}$')
  );

comment on column public.businesses.upi_id is 'The shop''s own UPI ID (lower case), typed by the owner for the counter "scan and pay" picture.';

-- ---------------------------------------------------------------------------
-- 2. Referral rules (data, one row)
-- ---------------------------------------------------------------------------
create table public.referral_rules (
  id boolean primary key default true check (id),
  feature_key text not null default 'ai_text_generation' check (char_length(feature_key) between 1 and 40),
  bonus_credits integer not null check (bonus_credits between 1 and 1000),
  max_per_year integer not null check (max_per_year between 0 and 100),
  -- A payment in the last N days of an India-time month gives the credits for the next month instead.
  next_month_in_last_days integer not null check (next_month_in_last_days between 0 and 27),
  updated_at timestamptz not null default now()
);

comment on table public.referral_rules is 'Referral reward (owner''s decision 2026-12-12). Read only through referral_summary().';

insert into public.referral_rules (id, feature_key, bonus_credits, max_per_year, next_month_in_last_days)
values (true, 'ai_text_generation', 20, 5, 10);

alter table public.referral_rules enable row level security;
revoke all on public.referral_rules from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Codes and referrals
-- ---------------------------------------------------------------------------
create table public.referral_codes (
  business_id uuid primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- 6 letters/digits without 0, O, 1, I (easy to read out on the phone).
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  created_at timestamptz not null default now(),
  constraint referral_codes_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade
);

create index referral_codes_owner_idx on public.referral_codes (owner_id);

alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from public, anon, authenticated;
grant select on public.referral_codes to authenticated;

create policy "Owners read their own referral code" on public.referral_codes
  for select to authenticated
  using (owner_id = (select auth.uid()));

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_business_id uuid not null,
  referrer_owner_id uuid not null references auth.users (id) on delete cascade,
  referred_business_id uuid not null unique,
  referred_owner_id uuid not null references auth.users (id) on delete cascade,
  code text not null check (char_length(code) <= 12),
  status text not null default 'PENDING' check (status in ('PENDING', 'REWARDED', 'OVER_LIMIT')),
  order_id uuid references public.billing_orders (id) on delete set null,
  reward_credits integer check (reward_credits is null or reward_credits > 0),
  reward_period date,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  constraint referrals_referrer_fkey
    foreign key (referrer_business_id, referrer_owner_id) references public.businesses (id, owner_id) on delete cascade,
  constraint referrals_referred_fkey
    foreign key (referred_business_id, referred_owner_id) references public.businesses (id, owner_id) on delete cascade,
  constraint referrals_not_self check (referrer_business_id <> referred_business_id and referrer_owner_id <> referred_owner_id),
  constraint referrals_decided check ((status = 'PENDING') = (decided_at is null)),
  constraint referrals_reward check ((status = 'REWARDED') = (reward_credits is not null and reward_period is not null))
);

comment on table public.referrals is 'Who told whom about DukaanSathi. Written only by referral_claim() and referral_reward().';

create index referrals_referrer_idx on public.referrals (referrer_business_id, status);
create index referrals_referrer_owner_idx on public.referrals (referrer_owner_id);
create index referrals_referred_owner_idx on public.referrals (referred_owner_id);
create index referrals_order_idx on public.referrals (order_id);

alter table public.referrals enable row level security;
revoke all on public.referrals from public, anon, authenticated;
grant select on public.referrals to authenticated;

create policy "Both shops read their referral" on public.referrals
  for select to authenticated
  using (referrer_owner_id = (select auth.uid()) or referred_owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 4. Functions
-- ---------------------------------------------------------------------------

-- The caller's referral code, made on first use (one per shop).
create or replace function public.referral_my_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_code text;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  select b.id into v_business
  from public.businesses b
  where b.owner_id = v_uid and b.onboarding_completed_at is not null
  order by b.created_at
  limit 1;
  if v_business is null then
    raise exception 'no shop yet' using errcode = 'P0001';
  end if;

  select c.code into v_code from public.referral_codes c where c.business_id = v_business;
  if v_code is not null then
    return v_code;
  end if;

  for attempt in 1..20 loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1);
    end loop;
    begin
      insert into public.referral_codes (business_id, owner_id, code) values (v_business, v_uid, v_code);
      return v_code;
    exception when unique_violation then
      -- The same shop in two tabs: return the stored code. Another shop's code: try another one.
      select c.code into v_code from public.referral_codes c where c.business_id = v_business;
      if v_code is not null then
        return v_code;
      end if;
    end;
  end loop;
  raise exception 'could not make a code' using errcode = 'P0001';
end;
$$;

revoke execute on function public.referral_my_code() from public, anon;
grant execute on function public.referral_my_code() to authenticated;

-- The caller's shop says which shop told it about DukaanSathi. Allowed once, before its Lite setup is paid.
-- Returns: claimed | already | own | invalid | too_late | no_shop.
create or replace function public.referral_claim(p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_referrer record;
  v_inserted uuid;
begin
  if v_uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  select b.id into v_business from public.businesses b where b.owner_id = v_uid order by b.created_at limit 1;
  if v_business is null then
    return 'no_shop';
  end if;
  if v_code !~ '^[A-HJ-NP-Z2-9]{6}$' then
    return 'invalid';
  end if;
  select c.business_id, c.owner_id into v_referrer from public.referral_codes c where c.code = v_code;
  if not found then
    return 'invalid';
  end if;
  if v_referrer.business_id = v_business or v_referrer.owner_id = v_uid then
    return 'own';
  end if;
  if exists (select 1 from public.referrals r where r.referred_business_id = v_business) then
    return 'already';
  end if;
  if exists (
    select 1 from public.billing_orders o join public.billing_products p on p.id = o.product_id
    where o.business_id = v_business and o.status = 'PAID' and p.slug = 'lite-setup'
  ) then
    return 'too_late';
  end if;

  insert into public.referrals (referrer_business_id, referrer_owner_id, referred_business_id, referred_owner_id, code)
  values (v_referrer.business_id, v_referrer.owner_id, v_business, v_uid, v_code)
  on conflict (referred_business_id) do nothing
  returning id into v_inserted;
  return case when v_inserted is null then 'already' else 'claimed' end;
end;
$$;

revoke execute on function public.referral_claim(text) from public, anon;
grant execute on function public.referral_claim(text) to authenticated;

-- What the caller's shop sees on "मित्र दुकानदाराला सांगा": its code (if made), how many shops it told joined and
-- paid, rewards this year, the rules, and whether it can still say who told it.
create or replace function public.referral_summary()
returns table (
  code text,
  joined integer,
  paid integer,
  rewarded_this_year integer,
  credits_this_year integer,
  max_per_year integer,
  bonus_credits integer,
  next_month_in_last_days integer,
  referred_by_someone boolean,
  can_claim boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_year double precision := extract(year from (now() at time zone 'Asia/Kolkata'));
begin
  if v_uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  select b.id into v_business from public.businesses b where b.owner_id = v_uid order by b.created_at limit 1;
  if v_business is null then
    return;
  end if;
  return query
  select
    (select c.code from public.referral_codes c where c.business_id = v_business),
    (select count(*)::integer from public.referrals r where r.referrer_business_id = v_business),
    (select count(*)::integer from public.referrals r where r.referrer_business_id = v_business and r.status <> 'PENDING'),
    (select count(*)::integer from public.referrals r
      where r.referrer_business_id = v_business and r.status = 'REWARDED'
        and extract(year from (r.decided_at at time zone 'Asia/Kolkata')) = v_year),
    (select coalesce(sum(r.reward_credits), 0)::integer from public.referrals r
      where r.referrer_business_id = v_business and r.status = 'REWARDED'
        and extract(year from (r.decided_at at time zone 'Asia/Kolkata')) = v_year),
    rr.max_per_year,
    rr.bonus_credits,
    rr.next_month_in_last_days,
    exists (select 1 from public.referrals r where r.referred_business_id = v_business),
    not exists (select 1 from public.referrals r where r.referred_business_id = v_business)
      and not exists (
        select 1 from public.billing_orders o join public.billing_products p on p.id = o.product_id
        where o.business_id = v_business and o.status = 'PAID' and p.slug = 'lite-setup'
      )
  from public.referral_rules rr
  where rr.id;
end;
$$;

revoke execute on function public.referral_summary() from public, anon;
grant execute on function public.referral_summary() to authenticated;

-- The reward, run only from billing_apply_order_event() when a referred shop's Lite setup is paid. Internal.
create or replace function public.referral_reward(p_business uuid, p_order uuid, p_at timestamptz)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rule public.referral_rules;
  v_ref public.referrals;
  v_day date := (p_at at time zone 'Asia/Kolkata')::date;
  v_period date;
  v_next date;
  v_count integer;
begin
  select * into v_rule from public.referral_rules where id;
  if v_rule.id is null then
    return 'no_rules';
  end if;
  select * into v_ref from public.referrals r where r.referred_business_id = p_business and r.status = 'PENDING' for update;
  if v_ref.id is null then
    return 'no_referral';
  end if;

  select count(*) into v_count from public.referrals r
  where r.referrer_business_id = v_ref.referrer_business_id and r.status = 'REWARDED'
    and extract(year from (r.decided_at at time zone 'Asia/Kolkata')) = extract(year from v_day);
  if v_count >= v_rule.max_per_year then
    update public.referrals set status = 'OVER_LIMIT', order_id = p_order, decided_at = p_at where id = v_ref.id;
    return 'over_limit';
  end if;

  v_period := date_trunc('month', v_day)::date;
  v_next := (v_period + interval '1 month')::date;
  -- Days left in the month, today included (31 Dec: 1). In the last N days the credits are for next month.
  if v_next - v_day <= v_rule.next_month_in_last_days then
    v_period := v_next;
  end if;

  insert into public.usage_ledger (business_id, owner_id, feature_key, period_start, amount, transaction_type, reference_type, reference_id, description)
  values (v_ref.referrer_business_id, v_ref.referrer_owner_id, v_rule.feature_key, v_period, v_rule.bonus_credits, 'BONUS', 'referral',
          v_ref.id::text, 'Referral reward: a shop you told about DukaanSathi paid for its setup');

  update public.referrals
     set status = 'REWARDED', order_id = p_order, reward_credits = v_rule.bonus_credits, reward_period = v_period, decided_at = p_at
   where id = v_ref.id;
  return 'rewarded';
end;
$$;

revoke execute on function public.referral_reward(uuid, uuid, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Paid orders: the Lite setup now also settles a referral (same function as Stage E, one line added)
-- ---------------------------------------------------------------------------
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
  v_referral text;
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
    -- Competitor features stage 3: the shop that told this one about DukaanSathi gets its reward. A problem with the
    -- reward never stops the payment from being recorded (the referral then stays pending and the log says so).
    begin
      v_referral := public.referral_reward(v_business, v_order_id, v_at);
    exception when others then
      v_referral := 'error';
    end;
  elsif v_product.slug = 'website-yearly' then
    -- One more year from the end of the paid year (or from today if it already ended); a closed website reopens.
    update public.shop_websites w
       set paid_until = greatest(coalesce(w.paid_until, now()), now()) + make_interval(months => v_product.website_months),
           status = case when w.status = 'CLOSED' and w.snapshot is not null and w.approved_at is not null and w.published_at is not null
                         then 'PUBLISHED' else w.status end
     where w.business_id = v_business;
  end if;

  return jsonb_build_object('result', 'processed', 'business_id', v_business, 'product', v_product.slug)
    || case when v_referral is null then '{}'::jsonb else jsonb_build_object('referral', v_referral) end;
end;
$$;

revoke execute on function public.billing_apply_order_event(text, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. A trial's end keeps referral credits (same as stage 1, plus the referral bonus in what is kept)
-- ---------------------------------------------------------------------------
create or replace function public.billing_settle_trial(p_business_id uuid, p_owner_id uuid, p_feature text, p_period date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trial record;
  v_limit integer;
  v_used integer;
  v_bonus integer;
  v_balance integer;
  v_keep integer;
begin
  for v_trial in
    select s.id from public.business_subscriptions s
    where s.business_id = p_business_id and s.provider = 'trial'
      and s.current_period_end <= now()
      and (s.current_period_end at time zone 'Asia/Kolkata')::date >= p_period
      and not exists (
        select 1 from public.usage_ledger l
        where l.business_id = p_business_id and l.feature_key = p_feature and l.period_start = p_period
          and l.transaction_type = 'EXPIRY' and l.reference_type = 'trial' and l.reference_id = s.id::text
      )
  loop
    select coalesce(e.monthly_limit, 0) into v_limit
    from public.plan_entitlements e
    where e.plan_id = public.billing_current_plan_id(p_business_id) and e.feature_key = p_feature;
    v_limit := coalesce(v_limit, 0);

    select coalesce(-sum(l.amount), 0)::integer into v_used
    from public.usage_ledger l
    where l.business_id = p_business_id and l.feature_key = p_feature and l.period_start = p_period
      and l.transaction_type = 'USAGE'
      and (l.state = 'COMMITTED' or (l.state = 'PENDING' and l.created_at > now() - interval '15 minutes'));

    -- Referral rewards are the shop's own, not the trial's: they stay.
    select coalesce(sum(l.amount), 0)::integer into v_bonus
    from public.usage_ledger l
    where l.business_id = p_business_id and l.feature_key = p_feature and l.period_start = p_period
      and l.transaction_type = 'BONUS' and l.reference_type = 'referral';

    v_balance := public.billing_balance(p_business_id, p_feature, p_period);
    v_keep := greatest(0, v_limit + v_bonus - v_used);

    insert into public.usage_ledger (business_id, owner_id, feature_key, period_start, amount, transaction_type, reference_type, reference_id, description)
    values (p_business_id, p_owner_id, p_feature, p_period, -greatest(0, v_balance - v_keep), 'EXPIRY', 'trial', v_trial.id::text,
      'Free trial ended: trial credits removed');
  end loop;
end;
$$;

revoke execute on function public.billing_settle_trial(uuid, uuid, text, date) from public, anon, authenticated;
