@AGENTS.md

# Dukaan Sathi — development rules

AI-powered marketing assistant for small local businesses in rural and semi-urban India.
Users are shop owners on smartphones with little digital-marketing experience.

## Before any work
1. Read `PROJECT_PHASES.md`: find the last completed phase and the next one.
2. Inspect the repository before modifying anything. Reuse what exists; never rebuild a completed phase.
3. Build **only** the phase you were asked for. Never start the next phase on your own. Stop when it is done.
4. Update `PROJECT_PHASES.md` and `docs/PHASE_<n>.md` at the end of every phase.

## Stack
Next.js 16 App Router · React 19 · TypeScript (strict) · Tailwind CSS 4 · Supabase (Postgres, Auth via `@supabase/ssr`) · Zod 4 · React Hook Form · Lucide · Vitest · Playwright · Vercel.
Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before using an unfamiliar API. Middleware is `proxy.ts`.

## Architecture rules
- Server Components by default; `'use client'` only for interactivity.
- Get the user and their data only through `lib/auth/dal.ts` and `lib/data/*` (which call the DAL and filter by owner). Every page and Server Action re-checks the session; layouts and `proxy.ts` are not security boundaries.
- Writes go through `lib/services/*`, after validating with the Zod schemas in `lib/validation/*`. Validate on the server even if the client already did.
- One Supabase client per request (`lib/supabase/server.ts`). No global clients.
- Config lives in `lib/config/*` (categories, languages, navigation, site, content types/statuses/transitions, marketing options). Never hard-code these lists in components.
- Content status changes must follow `STATUS_TRANSITIONS` (`lib/config/content.ts`), which mirrors the `content_items_guard` database trigger — change both together.
- Dates are stored as UTC and shown/entered in IST via `lib/utils/datetime.ts`.
- User-facing text lives in `lib/i18n/messages/*`. English (`en.ts`) is complete; other languages may be partial and fall back to English.
- AI, payments, WhatsApp, social APIs: only behind interfaces in `services/<area>/`. Never import a vendor SDK into pages or components.
- AI: call only `generateMarketingContent()` (`services/ai/service.ts`) from server code, after resolving the owner's business server-side; the other entry points are `writeVideoParts()` (same file, owner's request 2026-12-05), used only by `writeAiVideoPlan()` for AI video parts, and `polishBusinessDescription()` (same file, master prompt 7B, Phase 10), used only by `polishDescriptionAction()` (`app/profile/actions.ts`) for "लिहायला मदत करा": it tidies ONLY the owner's own description words (never new facts, prices, offers, awards or years; `DESCRIPTION_RULES`), on an explicit tap, inside `withUsage('ai_text_generation')`, and the result goes back into the box for the owner to check — it is saved only when they tap Next. Prompts live only in `services/ai/prompts.ts`; output fields per type only in `OUTPUT_SPEC` (`services/ai/output.ts`; video parts: `normalizeVideoParts()`). Generate only on explicit user action; no automatic retries; tests use `AI_PROVIDER=mock` (never a paid API). Exception, owner-approved (Phase 9): **Autopilot** (`lib/autopilot/generator.ts`) prepares posts weekly without a tap, ONLY for plans with `autopilot_posts_per_week > 0` whose owner turned it on; it runs once per week per shop (`autopilot_begin`), each post reserves/commits/releases an AI post credit, and posts are saved as DRAFT — nothing is published until the owner approves each post (`approveAutopilotPostAction`).
- Media: pictures only through `generateMarketingImage()` (`services/media/service.ts`), prompts only in `services/media/prompts.ts` (visuals only — no text, prices or logos in pictures). Files go to the private `business-media` bucket under `<owner_id>/`, are inspected by content (`lib/media/image-file.ts`) and shown only via server-created signed URLs. Visual templates are keyed by Phase 2 template slugs (`lib/config/poster-templates.ts`). Tests use `MEDIA_PROVIDER=mock`. Exception, owner-requested (Phase 9): **direct posters** go only through `generateDirectPoster()` with `buildDirectPosterPrompt()` — the model may draw ONLY the owner's own lines, word for word; the result is stored with `metadata.reviewed = false` and cannot be published (`needsReview()`, checked on the server) until the owner confirms its text, price and offer. Metered as `direct_poster`; tests use `DIRECT_POSTER_PROVIDER=mock`.
- Reel videos: rendered only in the owner's browser from the SAVED storyboard (`lib/media/reel-render.ts`, WebCodecs + mp4-muxer; no video service). Uploaded with a server-made one-time signed URL to `<owner_id>/videos/<content_id>/`, checked by content on the server (`checkReelVideo()`), one current VIDEO asset per reel. Published as Instagram/Facebook Reels and YouTube Shorts from a copy in `publishing/`; Instagram needs AAC sound.
- AI video (Premium, owner-approved), made in parts (owner's request, 2026-12-05): the SAVED storyboard is split into parts of whole scenes of at most 10 s (`splitIntoParts()`, `lib/media/ai-video-parts.ts`). Step 1, on an explicit tap: `writeAiVideoPlan()` (`lib/services/ai-video.ts`) → `writeVideoParts()` writes what each part shows (one `ai_text_generation` credit through `withUsage()`). The parts live only in `content_items.ai_video_plan` (REEL only), written only by `writeAiVideoPlan()` and keyed by `storyboardKey()`: when the saved storyboard changes, the parts must be written again before another part's video is made (checked on the server). Step 2: each part's video only through `startAiClip()` / `checkAiClip()` → `getVideoClipProvider()` (`services/video/`, Google Gemini Omni Flash through the Gemini API Interactions endpoint, background mode, same `GEMINI_API_KEY`; Veo was shut down on the Gemini API on 2026-10-22); each part's video is as long as the part (`partClipSeconds()`, 3–10 s), muted behind its scenes; prompts only in `services/video/prompts.ts` (`buildPartClipPrompt()`; visuals only — no text, prices, logos or speech). One explicit tap per part, one video being made at a time per reel, metered `ai_video` (reserve at start, commit when the clip is stored, release when it fails/is blocked/goes stale), no automatic retries. Clips are VIDEO assets (`metadata.kind = 'ai_clip'`, `scope = 'part'`, `part_id`) in `<owner_id>/videos/<content_id>/clips/`, one current video per part (writing the parts again removes them), played only behind that part's scenes without their own picture (`sceneBackgrounds()`, `clipSpan()` / `clipTime()`: stretched to the part, at least 0.75× speed, then the last frame holds; never published alone). Older per-scene clips still render. Tests use `AI_PROVIDER=mock` and `VIDEO_PROVIDER=mock`.
- Voiceover: only through `generateVoiceover()` (`services/voice/service.ts`), on an explicit tap, inside `withUsage('voiceover')`. It reads ONLY the owner's voiceover lines from the SAVED storyboard (`voiceoverText()`), word for word, in the language they are written in (worked out on the server by `voiceoverLanguage()`, else the reel's language; a native voice reads only its own language); the browser sends just the item and the voice. MP3 under `<owner_id>/voiceovers/<content_id>/`, shown via signed URLs; one current file per reel (old file removed). Tests use `VOICE_PROVIDER=mock`.
- Carousels (owner's request, 2026-12-04): slides are POSTER assets (`metadata.kind = 'carousel_slide'`) drawn in the owner's browser with the poster code (`renderPoster()`) and uploaded one per request (`saveCarouselSlide`, checked by content and exact size). The ordered list lives only in `content_items.carousel` (2–10 slides, CAROUSEL items only) and is written only by `saveCarouselRecord()` inside `withUsage('media_export')` (one credit per save; replaced slides are removed). Publishing takes the slides from the saved record on the server, never from the browser: Instagram/Facebook get every slide, other channels the cover; retries re-sign every slide (`publishing_retry_job(..., p_carousel_urls)`).
- Stock photos: only through `searchStockPhotos()` / `lookupStockPhoto()` (`services/stock/service.ts`). Searches are cached 24 h; a chosen photo is downloaded by the owner's browser from Pixabay hosts (Pixabay refuses server downloads from Vercel), uploaded, checked by content, confirmed by id with Pixabay on the server (credits never from the browser) and stored as the owner's own picture (`source_type = 'STOCK'`, photographer in metadata). Never hotlink stock photos outside the search grid; always show "from Pixabay" with results. Pixabay links expire after 24 h: cached results older than `STOCK_LINKS_MAX_AGE_MS` are searched again. Marathi/Hindi search words are translated to English only through `searchWordsInEnglish()` (`services/translate/`, Sarvam Translate): Devanagari searches only, on the owner's search, only the search words sent, cached 30 days, no retries, falls back to the owner's own words. Tests use `STOCK_PROVIDER=mock` and `TRANSLATE_PROVIDER=mock`.
- Billing: plans, prices and limits are data (`billing_plans`, `plan_entitlements`); never hard-code them. Metered operations go through `withUsage()` / `reserveUsage()` (`lib/billing/usage.ts`): reserve → run → commit on success / release on failure. Payment and subscription state change ONLY in `billing_process_webhook()` (signed webhooks, Vault secret); never from the browser or a Server Action. Providers live in `services/billing/`; tests use `BILLING_PROVIDER=mock`.
- No fake functionality, fake metrics or fake integrations. Unbuilt features show "Coming soon".

- Mobile sign-in (Phase 10): Supabase phone OTP only through `sendPhoneCode()` / `verifyPhoneCode()` (`app/(auth)/actions.ts`) and, in Settings, `addPhoneAction()` / `verifyAddedPhoneAction()`. Indian mobiles only (`normalizeIndianMobile()`). Every code sent or checked is counted first by `maySendCode()` / `mayCheckCode()` (`lib/auth/phone-login.ts`: per number and per network address, stored only as keyed hashes by `auth_rate_hit()`, fails closed). Off unless `PHONE_LOGIN=on` and the server secret is set ("Coming soon" otherwise). One person, one account: the other method is added to the same account in Settings, never a second account. Tests use Supabase test numbers with a fixed code; never send real SMS.

## Security rules
- RLS on every table in `public`, with explicit policies per operation (`USING` + `WITH CHECK`). No "allow all authenticated" policies.
- Ownership comes from `auth.uid()`, never from client input or user metadata. Never accept `owner_id`/`user_id` from forms.
- Never expose a secret or service-role key to the browser. Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL` may be public. `GEMINI_API_KEY` and other AI keys are server-only and must never be logged.
- Show friendly messages; never show raw SQL/auth errors. Log details server-side.
- Redirect targets from query strings must pass `safeNextPath()`.

## Database rules
- Every schema change is a migration in `supabase/migrations/` (never dashboard-only changes).
- After a migration: run `npm run db:types`, add/adjust pgTAP tests in `supabase/tests/database/`, and check Supabase security advisors.
- Lists mirrored in DB check constraints (categories, languages, content types/statuses, marketing options) must match `lib/config/*` — `tests/unit/config-sync.test.ts` enforces this.
- Use `uuid` keys, `timestamptz`, `snake_case`. Trigger functions: `security definer` only when needed, `set search_path = ''`, and revoke `execute` from `anon`/`authenticated`.

## Naming
Files `kebab-case.tsx`; components `PascalCase`; functions/variables `camelCase`; DB `snake_case`; translation keys `area.name`.

## Testing (all must pass before a phase is complete)
`npm run lint` · `npm run typecheck` · `npm test` · `npm run build` · `npm run test:db` (or the remote runner, see docs/PHASE_1.md) · `npm run test:e2e` (see tests/e2e/README.md).

## Environment variables
Documented in `.env.example`. Real values go in `.env.local` (git-ignored) and Vercel. Never commit secrets or test passwords.

## Git
Meaningful commits per milestone (`feat:`, `fix:`, `test:`, `docs:`). Never commit `.env.local`. Do not rewrite shared history.
