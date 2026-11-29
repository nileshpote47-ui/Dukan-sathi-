-- Phase 9: Autopilot reels. Each week one of the prepared posts can be a reel (AI reel script + a storyboard built
-- from it, no picture AI). The owner turns it on or off; on approval the owner's phone makes the MP4 and it is
-- scheduled as a Reel. Nothing changes about approval: nothing is published without the owner's tap.

alter table public.autopilot_settings add column include_reel boolean not null default true;
comment on column public.autopilot_settings.include_reel is 'One of the week''s prepared posts is a reel (owner''s choice).';

-- autopilot_due also returns include_reel (return type changes: drop and create again, same grants).
drop function public.autopilot_due(text, date);
create function public.autopilot_due(p_secret text, p_week_start date)
returns table (
  business_id uuid,
  owner_id uuid,
  business jsonb,
  preferred_language text,
  owner_offers text,
  posts_per_week integer,
  post_time time,
  include_reel boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.publishing_assert_server(p_secret);
  return query
    select b.id, b.owner_id, to_jsonb(b), p.preferred_language, s.owner_offers, bp.autopilot_posts_per_week, s.post_time, s.include_reel
    from public.autopilot_settings s
    join public.businesses b on b.id = s.business_id and b.onboarding_completed_at is not null
    join public.billing_plans bp on bp.id = public.billing_current_plan_id(b.id)
    left join public.profiles p on p.user_id = b.owner_id
    where s.enabled and cardinality(s.account_ids) > 0
      and bp.autopilot_posts_per_week > 0
      and s.last_run_week is distinct from p_week_start
    order by s.updated_at
    limit 20;
end;
$$;
revoke execute on function public.autopilot_due(text, date) from public;
grant execute on function public.autopilot_due(text, date) to anon, authenticated;

-- autopilot_save also stores a reel's storyboard (content_items checks reel-only storyboards itself).
create or replace function public.autopilot_save(p_secret text, p_business_id uuid, p_week_start date, p_posts jsonb, p_commit uuid[], p_release uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_post jsonb;
  v_content uuid;
  v_saved integer := 0;
begin
  perform public.publishing_assert_server(p_secret);
  select b.owner_id into v_owner from public.businesses b where b.id = p_business_id;
  if v_owner is null then
    raise exception 'autopilot:business_not_found' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_posts) <> 'array' or jsonb_array_length(p_posts) > 14 then
    raise exception 'autopilot:invalid_posts' using errcode = '22023';
  end if;

  for v_post in select * from jsonb_array_elements(p_posts) loop
    insert into public.content_items (business_id, owner_id, title, content_type, language, description, offer_text,
      generated_copy, ai_provider, ai_model, ai_generated_at, storyboard)
    values (p_business_id, v_owner, v_post ->> 'title', v_post ->> 'content_type', v_post ->> 'language',
      nullif(v_post ->> 'description', ''), nullif(v_post ->> 'offer_text', ''),
      v_post -> 'generated_copy', v_post ->> 'ai_provider', v_post ->> 'ai_model', now(),
      case when v_post ->> 'content_type' = 'REEL' then v_post -> 'storyboard' end)
    returning id into v_content;

    insert into public.autopilot_posts (business_id, owner_id, content_item_id, week_start, slot, planned_for, idea)
    values (p_business_id, v_owner, v_content, p_week_start, (v_post ->> 'slot')::smallint,
      (v_post ->> 'planned_for')::timestamptz, coalesce(v_post -> 'idea', '{}'::jsonb));
    v_saved := v_saved + 1;
  end loop;

  update public.usage_ledger set state = 'COMMITTED', description = 'Used (Autopilot)'
  where id = any(coalesce(p_commit, '{}')) and business_id = p_business_id and state = 'PENDING';
  update public.usage_ledger set state = 'RELEASED', description = 'Not charged (Autopilot)'
  where id = any(coalesce(p_release, '{}')) and business_id = p_business_id and state = 'PENDING';
  return v_saved;
end;
$$;
