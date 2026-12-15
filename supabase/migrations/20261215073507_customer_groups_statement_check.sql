-- Competitor features stage 21 (customer groups), fix before release: the 20-groups-per-shop limit is now checked
-- once per statement, after it. The row-by-row check ran before each row of an UPDATE, so renaming a group with
-- several customers (one UPDATE of all its rows) counted the half-renamed group twice and was refused for a shop that
-- already had 20 groups. At the end of the statement the count is exact.
--
-- Same function name, message and error code as before (the app reads 23514 + "customer groups" as the friendly
-- "too many groups" message). Runs as the owner: under row-level security the owner sees all of their own customers.

drop trigger whatsapp_contacts_group_limit on public.whatsapp_contacts;
drop function public.whatsapp_contacts_group_limit();

create function public.whatsapp_contacts_group_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
       select 1
       from (select distinct n.business_id from new_rows n where n.customer_group is not null) as b
       where (
         select count(distinct c.customer_group) from public.whatsapp_contacts c
         where c.business_id = b.business_id and c.customer_group is not null
       ) > 20
     ) then
    raise exception 'A shop can have at most 20 customer groups' using errcode = '23514';
  end if;
  return null;
end;
$$;
revoke execute on function public.whatsapp_contacts_group_limit() from public, anon, authenticated;

-- A trigger with a transition table covers one event, so one for inserts and one for updates.
create trigger whatsapp_contacts_group_limit_insert
  after insert on public.whatsapp_contacts
  referencing new table as new_rows
  for each statement execute function public.whatsapp_contacts_group_limit();

create trigger whatsapp_contacts_group_limit_update
  after update on public.whatsapp_contacts
  referencing new table as new_rows
  for each statement execute function public.whatsapp_contacts_group_limit();
