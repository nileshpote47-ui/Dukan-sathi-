-- Competitor features stage 21 (owner's choice "ग्राहकांचे गट", 2026-12-15): the owner can put each customer of
-- "माझे ग्राहक" in one group of their own words ("शेतकरी", "घाऊक", "नेहमीचे ग्राहक"), then send an offer, the festival
-- offer or the WhatsApp item list to one group at a time (still one customer at a time from the owner's own WhatsApp).
--
-- One nullable column on whatsapp_contacts. The table keeps its row-level security and owner policies (publishing
-- migration): owners read and change only their own customers; the new column adds no new access. Mirrored in
-- lib/config/customers.ts: CUSTOMER_GROUP_MAX (30 characters) and CUSTOMER_GROUPS_MAX (20 groups per shop).

alter table public.whatsapp_contacts add column customer_group text;

-- 1–30 characters, no space at either end and no double spaces (the app tidies the owner's words the same way).
alter table public.whatsapp_contacts
  add constraint whatsapp_contacts_customer_group check (
    customer_group is null
    or (
      char_length(customer_group) between 1 and 30
      and customer_group = btrim(regexp_replace(customer_group, '\s+', ' ', 'g'))
    )
  );

comment on column public.whatsapp_contacts.customer_group is
  'The owner''s own group for this customer (e.g. "शेतकरी"), one per customer, null = no group (competitor features stage 21).';

-- At most 20 different groups per shop, so the group chips stay readable on a phone. Runs as the owner (no definer
-- rights needed: the owner can see all of their own customers under row-level security).
create or replace function public.whatsapp_contacts_group_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.customer_group is null
     or (tg_op = 'UPDATE' and new.customer_group is not distinct from old.customer_group) then
    return new;
  end if;
  if exists (
       select 1 from public.whatsapp_contacts c
       where c.business_id = new.business_id and c.customer_group = new.customer_group and c.id <> new.id
     ) then
    return new;
  end if;
  if (
       select count(distinct c.customer_group) from public.whatsapp_contacts c
       where c.business_id = new.business_id and c.customer_group is not null and c.id <> new.id
     ) >= 20 then
    raise exception 'A shop can have at most 20 customer groups' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function public.whatsapp_contacts_group_limit() from public, anon, authenticated;

create trigger whatsapp_contacts_group_limit
  before insert or update of customer_group on public.whatsapp_contacts
  for each row execute function public.whatsapp_contacts_group_limit();

-- Listing one group of a shop's customers.
create index whatsapp_contacts_business_group_idx on public.whatsapp_contacts (business_id, customer_group)
  where customer_group is not null;
