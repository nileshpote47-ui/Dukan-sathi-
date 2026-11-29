-- Phase 9: reel video export. The owner's phone renders the saved storyboard (pictures, on-screen text,
-- voiceover) into a 9:16 MP4 in the browser; the file is uploaded to the owner's own folder, checked by
-- content on the server and stored as a VIDEO media asset (one current video per reel). Published to
-- Instagram Reels, Facebook Reels and YouTube Shorts.

-- New asset type and file type (named constraints, so later changes can replace them).
alter table public.media_assets drop constraint media_assets_asset_type_check;
alter table public.media_assets add constraint media_assets_asset_type_check
  check (asset_type in ('IMAGE', 'POSTER', 'VIDEO'));
alter table public.media_assets drop constraint media_assets_mime_type_check;
alter table public.media_assets add constraint media_assets_mime_type_check
  check (mime_type in ('image/png', 'image/jpeg', 'image/webp', 'video/mp4'));

-- Pictures stay small; videos may be larger (largest reel: 60 s).
alter table public.media_assets drop constraint media_assets_file_size_check;
alter table public.media_assets add constraint media_assets_file_size_check
  check (file_size between 1 and 50000000 and (asset_type = 'VIDEO' or file_size <= 3500000));

-- A video is always an MP4 in the owner's videos folder; pictures are never MP4.
alter table public.media_assets add constraint media_assets_video_file
  check (
    (asset_type = 'VIDEO' and (mime_type is null or mime_type = 'video/mp4')
      and (storage_path is null or storage_path like owner_id::text || '/videos/%'))
    or (asset_type <> 'VIDEO' and (mime_type is null or mime_type <> 'video/mp4'))
  );

-- Bucket: MP4 allowed, larger files allowed (pictures are still limited by the app and the check above).
update storage.buckets
set allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'audio/mpeg', 'video/mp4'],
    file_size_limit = 50000000
where id = 'business-media';

-- Owners may upload only into their own folder, and MP4 files only into their videos/ or publishing/ folder.
drop policy "Owners can upload media files to their folder" on storage.objects;
create policy "Owners can upload media files to their folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'business-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (lower(storage.extension(name)) <> 'mp4' or (storage.foldername(name))[2] in ('videos', 'publishing'))
  );
