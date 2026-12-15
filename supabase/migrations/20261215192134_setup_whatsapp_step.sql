-- Competitor features stage 26 (from the owner's report 2026-12-15, feature 1 "FB, Instagram, WhatsApp Business,
-- Google profile setup wizard"): an optional "WhatsApp Business" step in the setup journey. Done = the shop's
-- WhatsApp number is saved (computed in lib/setup/status.ts); it is never required, so "setup complete", the finish
-- mark and the free Starter month do not change. Only the step lists change: the owner can say "नंतर करतो" for it
-- (business_setup.later_steps) and ask "मला समजलं नाही, विचारा" about it (setup_questions.step,
-- setup_question_begin()). Mirrors SETUP_STEPS / SETUP_QUESTION_TOPICS (lib/config/setup.ts, config-sync test).

alter table public.business_setup drop constraint business_setup_later_steps_check;
alter table public.business_setup add constraint business_setup_later_steps_check
  check (later_steps <@ array['WEBSITE', 'GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR', 'WHATSAPP']::text[]);

alter table public.setup_questions drop constraint setup_questions_step_check;
alter table public.setup_questions add constraint setup_questions_step_check
  check (step in ('WEBSITE', 'GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR', 'WHATSAPP', 'GENERAL'));

-- Same as 20261211012241_setup_journey.sql, with WHATSAPP in the list of steps.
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
  if p_step is null or p_step not in ('WEBSITE', 'GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR', 'WHATSAPP', 'GENERAL')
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
