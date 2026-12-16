-- Competitor features stage 28 (owner's report 2026-12-15, feature 16 "ग्राहक यादी (वाढदिवस, शेवटची भेट)"; owner's
-- choice "ग्राहकाची शेवटची भेट", 2026-12-16): the India-time day a customer last came to the shop, as the owner noted
-- it on "माझे ग्राहक" ("आज आला" or a date). The app uses it to show "शेवटची भेट: 12 दिवसांपूर्वी" and the customers
-- who have not come for a while, so the owner can send them an offer (still one at a time from the owner's own
-- WhatsApp). Only a date is kept: no time, no place, nothing about what was bought.
--
-- One nullable column on whatsapp_contacts. The table keeps its row-level security and owner policies (publishing
-- migration): owners read and change only their own customers; the new column adds no new access.

alter table public.whatsapp_contacts add column last_visit_on date;

-- Not before 2020 (a typing slip); mirrored in lib/config/customers.ts (LAST_VISIT_EARLIEST).
alter table public.whatsapp_contacts
  add constraint whatsapp_contacts_last_visit_on check (last_visit_on >= date '2020-01-01');

comment on column public.whatsapp_contacts.last_visit_on is
  'India-time day the customer last came to the shop, noted by the owner; null = not noted (competitor features stage 28).';

-- Never after today in India (a check constraint cannot use the clock). Runs as the owner: it only reads the new row.
create or replace function public.whatsapp_contacts_last_visit_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.last_visit_on is not null and new.last_visit_on > (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'A last visit cannot be after today' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function public.whatsapp_contacts_last_visit_guard() from public, anon, authenticated;

create trigger whatsapp_contacts_last_visit_guard
  before insert or update of last_visit_on on public.whatsapp_contacts
  for each row execute function public.whatsapp_contacts_last_visit_guard();
