-- Competitor features, stage 4 (owner's choices 2026-12-12): customers' birthdays.
--
-- A customer's birthday is kept as a day and a month only: no year (owner's decision 2026-12-12, so the shop keeps as
-- little personal data as it needs). The owner fills it in on "माझे ग्राहक"; on the day, Home and the birthdays page
-- offer a ready wish to send from the owner's own WhatsApp (nothing is sent by the app). 29 February is a real
-- birthday: in other years it is remembered on 28 February (worked out in the app).
--
-- The "ऑफरसाठी जोडा" QR (the other half of stage 4) needs no database change: it opens WhatsApp with the shop's own
-- number, and a customer who messages is added by the owner with the existing "They messaged us on WhatsApp"
-- (whatsapp_message) consent source.
--
-- The table keeps its row-level security and owner policies (whatsapp_contacts, publishing migration): owners read
-- and change only their own customers; the new columns add no new access.

alter table public.whatsapp_contacts
  add column birthday_month smallint,
  add column birthday_day smallint;

alter table public.whatsapp_contacts
  add constraint whatsapp_contacts_birthday_pair check ((birthday_month is null) = (birthday_day is null)),
  add constraint whatsapp_contacts_birthday_month check (birthday_month between 1 and 12),
  add constraint whatsapp_contacts_birthday_day check (
    birthday_day between 1 and case
      when birthday_month = 2 then 29
      when birthday_month in (4, 6, 9, 11) then 30
      else 31
    end
  );

comment on column public.whatsapp_contacts.birthday_month is
  'Customer''s birthday month (1-12), set by the owner; no year is kept (competitor features stage 4).';
comment on column public.whatsapp_contacts.birthday_day is
  'Customer''s birthday day of the month, valid for birthday_month (29 February allowed); no year is kept.';
