-- publishing_retry_job: a job without slides (payload.carousel missing) must refuse slide links too
-- (jsonb_typeof(null) is null, so the earlier check let it through).
create or replace function public.publishing_retry_job(p_secret text, p_job_id uuid, p_media_url text, p_carousel_urls jsonb default null)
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
    if coalesce(jsonb_typeof(v_payload -> 'carousel'), '') <> 'array'
       or coalesce(jsonb_typeof(p_carousel_urls), '') <> 'array'
       or jsonb_array_length(p_carousel_urls) <> jsonb_array_length(v_payload -> 'carousel')
       or exists (
         select 1 from jsonb_array_elements(p_carousel_urls) u
         where jsonb_typeof(u) <> 'string' or char_length(u #>> '{}') not between 1 and 2000
       )
    then
      raise exception 'publishing:media_not_found' using errcode = 'P0001';
    end if;
    update public.publishing_job_payloads set payload = jsonb_set(payload, '{carousel}', p_carousel_urls) where job_id = p_job_id;
  end if;
end;
$$;

revoke execute on function public.publishing_retry_job(text, uuid, text, jsonb) from public, anon;
grant execute on function public.publishing_retry_job(text, uuid, text, jsonb) to authenticated;
