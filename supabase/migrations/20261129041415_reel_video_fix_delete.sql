-- Recorded fix: the first version of media_assets_video_file also required content_item_id, which would have
-- blocked deleting a reel (content_item_id is set null on delete). The app removes a reel's videos itself.
alter table public.media_assets drop constraint media_assets_video_file;
alter table public.media_assets add constraint media_assets_video_file
  check (
    (asset_type = 'VIDEO' and (mime_type is null or mime_type = 'video/mp4')
      and (storage_path is null or storage_path like owner_id::text || '/videos/%'))
    or (asset_type <> 'VIDEO' and (mime_type is null or mime_type <> 'video/mp4'))
  );
