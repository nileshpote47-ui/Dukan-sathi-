-- AI video in parts (owner's request, 2026-12-05): a reel's AI video is made in parts of about 8-10 seconds.
--
-- * content_items.ai_video_plan: the reel's AI video parts, written by AI from the SAVED storyboard (which scenes
--   each part covers, a short note in the reel's language and the visual direction for the video maker), validated
--   by lib/validation/ai-video.ts and written only by lib/services/ai-video.ts. REEL items only.
-- * Each part's clip is the owner's own VIDEO media asset (metadata.kind = 'ai_clip', scope = 'part', part_id).
--   Clips stay metered as 'ai_video' (one credit per part video); nothing else changes in billing.

alter table public.content_items
  add column ai_video_plan jsonb
    check (
      jsonb_typeof(ai_video_plan) = 'object'
      and jsonb_typeof(ai_video_plan -> 'parts') = 'array'
      and jsonb_array_length(ai_video_plan -> 'parts') between 1 and 8
      and pg_column_size(ai_video_plan) <= 16000
    );

alter table public.content_items
  add constraint content_items_ai_video_plan_reel_only check (ai_video_plan is null or content_type = 'REEL');

comment on column public.content_items.ai_video_plan is
  'AI video parts of a reel (1-8 parts of about 8-10 s: scene ids, note, visual direction), validated by lib/validation/ai-video.ts.';
