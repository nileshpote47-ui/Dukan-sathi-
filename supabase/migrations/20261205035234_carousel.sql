-- Carousels (owner's request, 2026-12-04): a swipeable post of 2–10 slides.
--
-- * New content type CAROUSEL on content_items and content_templates (mirrors CONTENT_TYPES in
--   lib/config/content.ts; tests/unit/config-sync.test.ts reads the named constraints below).
-- * content_items.carousel: the saved carousel (template, size and the slides with their texts,
--   picture and rendered image), validated by lib/validation/carousel.ts. Each rendered slide is the
--   owner's own POSTER media asset (metadata.kind = 'carousel_slide').
-- * publishing_retry_job gets p_carousel_urls: a manual retry re-signs every slide link of a carousel
--   post (the first slide's link stays media_url), never adds or removes slides.

-- Content type -------------------------------------------------------------------------------------
alter table public.content_items drop constraint content_items_content_type_check;
alter table public.content_items
  add constraint content_items_content_type_check
    check (content_type in ('POST', 'OFFER', 'POSTER', 'REEL', 'CAROUSEL', 'WHATSAPP', 'FESTIVAL', 'OTHER'));

alter table public.content_templates drop constraint content_templates_content_type_check;
alter table public.content_templates
  add constraint content_templates_content_type_check
    check (content_type in ('POST', 'OFFER', 'POSTER', 'REEL', 'CAROUSEL', 'WHATSAPP', 'FESTIVAL', 'OTHER'));

-- Saved carousel -----------------------------------------------------------------------------------
alter table public.content_items
  add column carousel jsonb
    check (
      jsonb_typeof(carousel) = 'object'
      and jsonb_typeof(carousel -> 'slides') = 'array'
      and jsonb_array_length(carousel -> 'slides') between 2 and 10
      and pg_column_size(carousel) <= 24000
    );

alter table public.content_items
  add constraint content_items_carousel_type_only check (carousel is null or content_type = 'CAROUSEL');

comment on column public.content_items.carousel is
  'Saved carousel (template, aspect ratio, 2-10 slides: texts, picture id, rendered slide asset id), validated by lib/validation/carousel.ts.';

-- Retry with fresh slide links ---------------------------------------------------------------------
drop function public.publishing_retry_job(text, uuid, text);

create function public.publishing_retry_job(p_secret text, p_job_id uuid, p_media_url text, p_carousel_urls jsonb default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.publishing_jobs%rowtype;
  v_payload jsonb;
begin
  perform public.publishing_assert_server(p_secret);
  select * into v_job from public.publishing_jobs where id = p_job_id and owner_id = (select auth.uid()) for update;
  if not found or v_job.status <> 'FAILED' or not public.publishing_retryable(v_job.error_code) or v_job.attempt_count >= 5 then
    raise exception 'publishing:not_retryable' using errcode = 'P0001';
  end if;
  begin
    update public.publishing_jobs
    set status = 'QUEUED', scheduled_for = now(), next_attempt_at = null, error_code = null, error_message = null
    where id = p_job_id;
  exception when unique_violation then
    raise exception 'publishing:duplicate' using errcode = 'P0001';
  end;
  if p_media_url is not null then
    update public.publishing_job_payloads set media_url = p_media_url where job_id = p_job_id;
  end if;
  if p_carousel_urls is not null then
    select payload into v_payload from public.publishing_job_payloads where job_id = p_job_id;
    -- Only fresh links for the same slides: a carousel job keeps its slide count, other jobs get none.
    if jsonb_typeof(v_payload -> 'carousel') <> 'array'
       or jsonb_typeof(p_carousel_urls) <> 'array'
       or jsonb_array_length(p_carousel_urls) <> jsonb_array_length(v_payload -> 'carousel')
       or exists (select 1 from jsonb_array_elements(p_carousel_urls) u where jsonb_typeof(u) <> 'string' or char_length(u #>> '{}') not between 1 and 2000)
    then
      raise exception 'publishing:media_not_found' using errcode = 'P0001';
    end if;
    update public.publishing_job_payloads set payload = jsonb_set(payload, '{carousel}', p_carousel_urls) where job_id = p_job_id;
  end if;
end;
$$;

-- Signed-in owner only (needs auth.uid()), as before.
revoke execute on function public.publishing_retry_job(text, uuid, text, jsonb) from public, anon;
grant execute on function public.publishing_retry_job(text, uuid, text, jsonb) to authenticated;
