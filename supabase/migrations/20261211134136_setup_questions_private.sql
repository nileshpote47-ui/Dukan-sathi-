-- Phase 10, Stage D (follow-up): the setup question counter is private to the server.
--
-- Owners could read their own setup_questions rows (and so their ids) and then call setup_question_release(id) to
-- give back questions that were already answered, getting round the daily and per-minute AI limits. Nothing in the
-- app reads this table: the counter is read only inside setup_question_begin() (security definer), and the id of a
-- question goes only to the server action that asked it, never to the browser. So owners no longer read the table at
-- all, and a question can only be given back within two minutes of being asked (an AI answer that fails does so
-- well within that time).

drop policy if exists "Owners can view their setup questions" on public.setup_questions;
revoke all on public.setup_questions from anon, authenticated;

comment on table public.setup_questions is 'One row per AI setup answer asked for, to count the limits. No question text is stored. Written only by setup_question_begin() and setup_question_release(); not readable by owners (RLS on, no policies).';

create or replace function public.setup_question_release(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.setup_questions
   where id = p_id and owner_id = auth.uid() and asked_at > now() - interval '2 minutes';
$$;

revoke execute on function public.setup_question_release(uuid) from public, anon;
grant execute on function public.setup_question_release(uuid) to authenticated;
