-- Narrow table privileges that were left at Supabase's defaults (full check, 2026-12-13). Row-level security already
-- kept every row safe; this removes privileges no screen uses: visitors get nothing, owners never TRUNCATE, TRIGGER or
-- REFERENCES, and Autopilot posts are added and removed only by the server-secret functions.
revoke all on table public.autopilot_settings from anon;
revoke all on table public.autopilot_posts from anon;
revoke truncate, trigger, references on table public.autopilot_settings, public.autopilot_posts, public.posting_slots from authenticated;
revoke insert, delete on table public.autopilot_posts from authenticated;
