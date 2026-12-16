-- Competitor features stage 33 (owner's request 2026-12-16: "QR वरून ग्राहक जोडा मध्ये ग्राहक QR scan करून WhatsApp
-- ला 'मला तुमच्या ऑफर पाठवा' मेसेज करतो, त्या वेळेस ग्राहक आपोआप ग्राहक यादीमध्ये जोडला गेला पाहिजे").
--
-- WhatsApp gives the app no way to read the messages that reach the shop's own WhatsApp (no WhatsApp Business API, Meta
-- app not Live), so a message alone can never add anyone. Instead the join QR now opens the shop's join page
-- (/j/<code>): the customer types their own mobile number (and, if they like, their name) and taps "हो, मला ऑफर
-- पाठवा", which is their yes; they are added at once to that shop's "माझे ग्राहक" with the source 'qr_join', and can
-- then say hello to the shop on WhatsApp. Older QR pictures (straight to WhatsApp) keep working as before.
--
-- * shop_join_links: one random code per shop, made only by join_link_my_code() for the shop's owner (a new code on
--   request; the old one stops). Owners read their own; nobody writes it but that function.
-- * public_join_shop(code): the shop's name, place, number and post language for the join page (signed out). Only
--   what the printed QR picture already shows.
-- * customer_join(secret, code, phone, name): only the DukaanSathi server (server secret, after its own limits per
--   network address, number and shop) adds the customer: Indian mobiles only, never past 500 customers
--   (CUSTOMER_LIST_MAX), never changes a customer already in the list (so a customer who said "no" is never opted back
--   in, and the answer is the same whether the number was there or not).
-- * 'qr_join' joins the consent sources; only customer_join() may record it (owners cannot choose it).

-- ---------------------------------------------------------------------------
-- Consent source
-- ---------------------------------------------------------------------------
alter table public.whatsapp_contacts drop constraint whatsapp_contacts_opt_in_source_check;
alter table public.whatsapp_contacts add constraint whatsapp_contacts_opt_in_source_check
  check (opt_in_source in ('in_person', 'paper', 'website', 'sms', 'phone_call', 'whatsapp_message', 'qr_join'));

-- Owners (and visitors) never record 'qr_join' themselves: only the join page, through customer_join().
create function public.whatsapp_contacts_qr_join_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.opt_in_source = 'qr_join'
     and (tg_op = 'INSERT' or old.opt_in_source is distinct from 'qr_join')
     and current_user in ('anon', 'authenticated') then
    raise exception 'Only the shop''s join page records this consent' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function public.whatsapp_contacts_qr_join_guard() from public, anon, authenticated;
create trigger whatsapp_contacts_qr_join_guard
  before insert or update of opt_in_source on public.whatsapp_contacts
  for each row execute function public.whatsapp_contacts_qr_join_guard();

-- ---------------------------------------------------------------------------
-- The shop's join code
-- ---------------------------------------------------------------------------
create table public.shop_join_links (
  business_id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  code text not null check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  created_at timestamptz not null default now(),
  constraint shop_join_links_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade,
  constraint shop_join_links_code_unique unique (code)
);
create index shop_join_links_owner_idx on public.shop_join_links (owner_id);
create index shop_join_links_business_owner_idx on public.shop_join_links (business_id, owner_id);

comment on table public.shop_join_links is
  'The random code of a shop''s join page /j/<code> behind its "join for offers" QR (competitor features stage 33).';

revoke all on public.shop_join_links from anon, authenticated;
grant select on public.shop_join_links to authenticated;
alter table public.shop_join_links enable row level security;
create policy "Owners read their shop's join link" on public.shop_join_links
  for select to authenticated using ((select auth.uid()) = owner_id);
-- No insert, update or delete policies: written only by join_link_my_code().

-- The owner's join code, made on first use; p_new = true makes a new one (the old QR stops working).
create function public.join_link_my_code(p_new boolean default false)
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

  if coalesce(p_new, false) then
    delete from public.shop_join_links l where l.business_id = v_business;
  else
    select l.code into v_code from public.shop_join_links l where l.business_id = v_business;
    if v_code is not null then
      return v_code;
    end if;
  end if;

  for attempt in 1..20 loop
    v_code := '';
    for i in 1..8 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1);
    end loop;
    begin
      insert into public.shop_join_links (business_id, owner_id, code) values (v_business, v_uid, v_code);
      return v_code;
    exception when unique_violation then
      -- The same shop in two tabs: return the stored code. Another shop's code: try another one.
      select l.code into v_code from public.shop_join_links l where l.business_id = v_business;
      if v_code is not null then
        return v_code;
      end if;
    end;
  end loop;
  raise exception 'could not make a join code' using errcode = 'P0001';
end;
$$;
revoke execute on function public.join_link_my_code(boolean) from public, anon;
grant execute on function public.join_link_my_code(boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- The join page (signed out)
-- ---------------------------------------------------------------------------
-- Only what the printed QR picture already shows: the shop's name, place and number, and its post language.
create function public.public_join_shop(p_code text)
returns table (
  shop_name text,
  village text,
  taluka text,
  district text,
  whatsapp_number text,
  phone text,
  content_language text
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.business_name, b.village, b.taluka, b.district, b.whatsapp_number, b.phone, b.content_language
  from public.shop_join_links l
  join public.businesses b on b.id = l.business_id and b.owner_id = l.owner_id
  where l.code = upper(btrim(coalesce(p_code, '')))
    and b.onboarding_completed_at is not null
  limit 1;
$$;
revoke execute on function public.public_join_shop(text) from public;
grant execute on function public.public_join_shop(text) to anon, authenticated;

-- The customer's yes from the join page. Returns joined | full | bad_phone | bad_name | invalid.
create function public.customer_join(p_secret text, p_code text, p_phone text, p_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_phone text := btrim(coalesce(p_phone, ''));
  v_name text := nullif(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'), '');
  v_business uuid;
  v_owner uuid;
begin
  perform public.publishing_assert_server(p_secret);

  if v_code !~ '^[A-HJ-NP-Z2-9]{8}$' then
    return 'invalid';
  end if;
  select l.business_id, l.owner_id into v_business, v_owner
  from public.shop_join_links l
  join public.businesses b on b.id = l.business_id and b.owner_id = l.owner_id
  where l.code = v_code and b.onboarding_completed_at is not null;
  if v_business is null then
    return 'invalid';
  end if;

  if v_phone !~ '^\+91[6-9][0-9]{9}$' then
    return 'bad_phone';
  end if;
  if v_name is not null and char_length(v_name) > 80 then
    return 'bad_name';
  end if;

  -- One join at a time per shop, so two customers at once cannot take the list past its limit.
  perform pg_advisory_xact_lock(hashtextextended('customer_join:' || v_business::text, 0));
  if (select count(*) from public.whatsapp_contacts c where c.business_id = v_business) >= 500 then
    return 'full';
  end if;

  -- A number already in the list is never changed (a customer who said "no" stays "no"); the answer is the same.
  insert into public.whatsapp_contacts (business_id, owner_id, phone_e164, name, opt_in_source, opt_in_at)
  values (v_business, v_owner, v_phone, v_name, 'qr_join', now())
  on conflict (business_id, phone_e164) do nothing;
  return 'joined';
end;
$$;
revoke execute on function public.customer_join(text, text, text, text) from public;
grant execute on function public.customer_join(text, text, text, text) to anon, authenticated;
