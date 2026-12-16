-- Competitor features stage 33 (QR join), follow-up: the join page speaks the same language as the QR picture the
-- customer scanned (pictureLanguage(): the shop's post language, else the owner's app language). Same columns as
-- before; only the language now falls back to the owner's app language.
create or replace function public.public_join_shop(p_code text)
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
  select b.business_name, b.village, b.taluka, b.district, b.whatsapp_number, b.phone,
         coalesce(b.content_language, p.preferred_language)
  from public.shop_join_links l
  join public.businesses b on b.id = l.business_id and b.owner_id = l.owner_id
  left join public.profiles p on p.user_id = b.owner_id
  where l.code = upper(btrim(coalesce(p_code, '')))
    and b.onboarding_completed_at is not null
  limit 1;
$$;
revoke execute on function public.public_join_shop(text) from public;
grant execute on function public.public_join_shop(text) to anon, authenticated;
