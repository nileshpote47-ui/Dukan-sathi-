# Phase 9 — UX Refresh & AI Studio

Requested after launch readiness (Phase 8). Based on a study of a comparable creator tool's interaction patterns (not its brand or visuals) and of Dukaan Sathi's own screens. The study and an interactive mockup were shared as a separate page.

| Stage | Scope | Status |
|---|---|---|
| 1 | Dashboard composer, one-tap AI from the content page, grouped navigation, attention bell, Devanagari fonts, illustrated tool cards | **COMPLETED** (2026-11-21) |
| 2 | "Ideas for today" (festival calendar + ideas per business category), weekly progress from real data, real poster-template previews | **COMPLETED** (2026-11-22) |
| 3a | **Direct poster**: AI designs the whole poster with the owner's own lines (GPT Image 2.6 Sunburst) | **COMPLETED** (2026-11-21) |
| 3b | Reel voiceover (Sarvam Bulbul) · free stock photos (Pixabay — Pexels stopped issuing keys) | **COMPLETED** (2026-11-22) |

## Stage 1 — what changed

### Dashboard: "What shall we make today: a reel, a poster or a WhatsApp status?"
- The page opens with one question and a composer (`components/dashboard/composer.tsx`): the owner writes one sentence in their own words or taps an example (Diwali offer, new stock, festival wishes, home delivery; text in en/mr/hi), chooses what it becomes (Reel script / Poster text / WhatsApp / Post / Offer / Festival) and the language on cards that show a sample line in that language.
- **Make it** runs `quickCreateWithAI` (`app/dashboard/content/ai-actions.ts`): validates (`quickCreateSchema`), creates a draft (title = first clause of the sentence, `lib/content/quick-title.ts`; the full sentence is kept as the description, word for word), then one AI generation through the shared `generateCopy` (`lib/services/ai-content.ts`: own business resolved on the server, plan limit + burst limit via `withUsage`). The owner lands on the content page with a "Your post is ready" confirmation. If the AI step fails (limit reached, provider down) the draft is kept and the message links to it.
- Remaining AI posts this month are shown under the heading and next to the button (from the Phase 5 usage summary; nothing is estimated).
- Below: a compact profile-completion strip, illustrated tool cards, recent content, content counts, and the plan with usage folded into "See this month's usage".

### Content page: Write with AI
- Content without AI copy shows **Write with AI** directly (`components/ai/write-with-ai-button.tsx` → `writeCopyForContent`): one explicit tap, metered like every generation, refuses to overwrite existing copy (Edit is still the place for new versions).

### Navigation
- Sidebar grouped into Create content / Reach customers / My shop (`NAV_GROUPS`, `lib/config/navigation.ts`), active item filled, the business card at the bottom (desktop and the phone "More" sheet).
- **Attention bell** (desktop sidebar and phone header) counts posts that failed in the last 7 days and accounts to reconnect (`getAttentionSummary`, head-only counts as the owner under RLS) and links to them; with nothing to do it says so.

### Look and feel
- Self-hosted Mukta (text) and Baloo 2 (headings) via `@fontsource` — both cover Latin and Devanagari, no external font requests; system fonts remain the fallback.
- New theme tokens (`--accent-foreground`, `--rose(-soft)`, `--indigo(-soft)`, light and dark) for illustrated tool cards; buttons and cards give press/hover feedback; `prefers-reduced-motion` respected globally.
- The shared AI generation code was moved out of the edit-page action into `lib/services/ai-content.ts`, so all three entry points behave identically.

### i18n
33 new strings in English, Marathi and Hindi (composer, examples, quotas, navigation groups, attention, Write with AI).

## Tests
- Unit: composer title + form input accepted by the content schema for every type and language, composer validation (strips client-supplied owner ids), example/language translations in en/mr/hi, navigation grouping (`tests/unit/hardening.test.ts`).
- E2E (`tests/e2e/experience.spec.ts`, mock AI): example sentence → Marathi offer with AI copy and the owner's words kept; Write with AI on the content page; grouped navigation, business card and bell, no horizontal scroll. Full regression: 52/52 end-to-end tests passed on the final build.

## Not changed
No database migration; no new environment variables; no new paid API. AI still runs only on an explicit tap, through the existing provider, limits and logging.

## Stage 2 — Ideas for today, this week, template previews

### Ideas for today (dashboard, above the composer)
- Up to two **upcoming festivals** within 21 days (`ideasForToday()`, `lib/ideas/today.ts`) from a curated calendar (`lib/config/festivals.ts`: Christmas 2026 → Diwali 2027, dates checked against published 2027 calendars; Dhanteras only for shops that sell gold, clothes, electronics or tools). Badge "Today / Tomorrow / In N days".
- Then two **everyday ideas** for the shop's group (grocery, mobile, fashion, agri, food, services, general; 4 per group), rotated by date so the dashboard changes daily.
- Tapping a card fills the composer with a ready sentence and the matching type (Offer, Festival, WhatsApp, Reel…), focuses it, and the owner edits and presses **Make it**. No AI call, no database, no cost until then.
- Text in English, Marathi and Hindi (`ideas.*`, `festival.*`).
- After `CALENDAR_COVERS_UNTIL` (2027-10-31) only everyday ideas show; extend the list yearly.

### This week
- Monday–Sunday in IST: a filled day when content was created, plus "N made · M published" (`getWeeklyProgress()`, `lib/data/progress.ts`, owner-filtered; published = publishing jobs with status PUBLISHED). Empty week → nudge to use an idea. No goals or streaks are invented.

### Real template previews
- In the poster editor each template card is a small (¼ size) real rendering by the same canvas code, with the owner's current lines and picture (`PosterCanvas scale`). Decorative for screen readers; the card keeps the template name.

### Tests
Unit `tests/unit/ideas.test.ts` (12): calendar dates valid/ordered/unique/in range, types and groups valid, every name/idea in en/mr/hi, look-ahead and ordering, festival day included and past excluded, group filter, daily rotation, after-calendar fallback, translated cards, IST week and day marking. E2E: ideas fill the composer and "This week" counts the content made (`experience.spec.ts`); each template card contains a canvas (`media.spec.ts`). Runs: unit 226/226; E2E 48/48 across experience, media, foundation, content, AI, direct poster, hardening, publishing and analytics.

## Stage 3b — Reel voiceover

**What the owner sees.** On the reel storyboard page, under the editor: **Voiceover**. The owner picks a female or male voice and taps **Make voiceover**: the voiceover lines they wrote in the saved storyboard are read aloud in the reel's language (Marathi, Hindi or English). The MP3 plays together with the preview (Play starts it from the same second) and can be downloaded. **Make a new voiceover** replaces it (uses one more).

**Voice choice.** OpenAI voices (gpt-4o-mini-tts, gpt-audio) were tried first; the owner found the Marathi pronunciation not native. Sarvam AI's Bulbul v3 (built for Indian languages) was chosen after the owner listened to samples. Voices: `priya` (female), `rahul` (male) — `VOICES` in `lib/config/voiceover.ts`. Since 2026-12-05 the panel offers native Bulbul v4 Flash voices per language instead (Priya and Rahul are kept for older voiceovers), see "Native voices for the reel voiceover" below. Price: ₹3 per 1,000 characters (a typical reel ≈ 150–300 characters ≈ ₹0.5–1). Commercial use of generated audio is licensed by Sarvam when credits are consumed (including free credits).

**How it works**
- `generateVoiceoverAction` (`app/dashboard/content/[id]/storyboard/actions.ts`): session → `voiceoverRequestSchema` (only item + voice) → the item's SAVED storyboard → `voiceoverText()` (owner lines, scene order, word for word) → `withUsage('voiceover')` (plan limit + burst limit 10 per 10 min) → `generateVoiceover()` → MP3 checked by content (`isMp3`) → `saveVoiceover()` uploads to `<owner_id>/voiceovers/<content_id>/<uuid>.mp3`, stores `{path, voice, language, chars, created_at}` on `content_items.voiceover`, removes the previous file. Any failure releases the credit; the provider is called once, no retries.
- Provider: `SarvamVoiceProvider` (`services/voice/providers/sarvam.ts`, plain HTTPS, `api-subscription-key` header, `bulbul:v3`, MP3, number/price normalisation on; safe error codes, 402 = credits used up). `getVoiceConfig()`: `sarvam` when `SARVAM_API_KEY` is set; `mock` for tests, refused in production.
- Deleting a reel also removes its voiceover file.

**Database.** Migration `20261122055753_voiceover.sql`: feature `voiceover` (check constraints, `billing_reserve_for`), limits Free 3 / Starter 20 / Growth 50 / Premium 100; `content_items.voiceover` (reels only, path must be inside the owner's own `voiceovers/` folder); bucket accepts `audio/mpeg`.

**Tests.** Unit `tests/unit/voiceover.test.ts` (12): owner lines only, request accepts only item + voice, record shape, Sarvam request/header/MP3 + error mapping (key never in messages), provider selection (mock refused in production), MP3 check by content, texts in en/mr/hi. pgTAP `voiceover.test.sql` 10/10 on the live database (rolled back): limits, MP3 allowed, own-folder and reels-only constraints, reserve/release/commit, isolation. E2E (`media.spec.ts`): write a line → save → make (female) → plays/downloads → new version (male) replaces the file → other owner cannot read it; ran with the mock voice and once with real Sarvam (2 real calls, 1.3–2.8 s).

## Stage 3b — Free stock photos (Pixabay)

**Why Pixabay.** Pexels (planned) stopped issuing new API keys in November 2026. Pixabay is free, allows commercial use without attribution, and requires apps to download photos to their own server instead of hotlinking, which matches how Dukaan Sathi stores pictures.

**What the owner sees.** In every picture picker (poster editor, each reel scene) a **Free photos** button opens a search box with suggestions for the shop's category (labels in Marathi/Hindi/English, e.g. मसाले → "indian spices"; Pixabay searches only in English). Tapping a photo saves it to the owner's pictures and selects it. "Free photos from Pixabay" is shown with results; the media page shows "Free photo (Pixabay)" and the photographer.

**How it works**
- `searchStockPhotosAction` → `stockSearchSchema` → burst limit (30 per 5 min) → `searchStockPhotos()` (cached 24 h by provider + query + page with `unstable_cache`; the key is never in the cache key or logs).
- Picking a photo: the owner's browser downloads the 1280 px version (fallback: the preview size) from Pixabay — Pixabay answers 429 to downloads from Vercel's shared server addresses but allows browser downloads (CORS `*`) — resizes it like any upload and sends it to `saveStockPhotoAction` → `stockSaveSchema` (numeric photo id + optional own content item) → burst limit (20 per 10 min) → `validateImage()` (checked by content) → `lookupStockPhoto()` confirms the id with Pixabay and supplies the photographer and page (never taken from the browser) → `storeMedia({ sourceType: 'STOCK', metadata.stock: {provider, photo_id, photographer, page_url} })`.
- Found in the live test: the first version downloaded on the server and got HTTP 429 from Pixabay on Vercel; fixed as above and verified on production.
- Not metered (the photos are free); search grid previews are the provider's URLs, shown only while searching, as Pixabay allows.
- Migration `20261122061947_stock_photos.sql`: `media_assets.source_type` allows `STOCK`.

**Tests.** Unit `tests/unit/stock.test.ts` (9): request parameters (English, photos only, safe search), off-host results dropped, browser download link only on Pixabay hosts (unsafe links skipped), credits looked up by id, error mapping without the key, provider selection (mock refused in production), input accepts only a numeric id, mock images pass the file check, suggestions + texts in en/mr/hi. E2E (`media.spec.ts`, mock provider): open → suggestion → more → tap → saved as STOCK with the photographer, linked to the content, shown on the media page. Full media suite 7/7.

## Accounts per post (owner's request, 2026-11-22)

One post can now go to several connected accounts at once; how many is plan data (`billing_plans.max_accounts_per_post`, migration `20261122075556_accounts_per_post.sql`): **Free 1 · Starter 1 · Growth 2 · Premium 4** (channels per plan: see below). Shown on the pricing page ("Accounts in one post: n").

- Publish page: accounts are checkboxes. On one-account plans the first account is ticked and picking another switches to it; on multi-account plans nothing is pre-ticked and further accounts are disabled at the limit, with a link to plans. One caption box and one preview per chosen channel; one WhatsApp number per post.
- Server (`createPublication`): plan limit and remaining posts checked first, then EVERY chosen account is checked (connected, channel rules, picture, WhatsApp template and customers); only if all pass is one job created per account, so a mistake never sends to some accounts and not others. Results are reported per account. Each job uses one post credit as before.
- Channels: Facebook, Instagram, WhatsApp (customers), YouTube, Google Business Profile — all manual. Autopilot (next) will post only to Facebook, Instagram and WhatsApp.
- Tests: unit (input: 1–10 unique accounts, known channels only), pgTAP `accounts_per_post.test.sql` 3/3 on the live database, E2E: Free switches between accounts; Growth (run with `E2E_PLAN_ACCOUNTS=growth` and a temporary subscription, README) scheduled one post to Facebook + Instagram, third account blocked, nothing pre-ticked — passed; publishing/analytics regression passed.

## Channels per plan (owner's decision, 2026-11-22)

| Plan | Channels | Connected accounts | Accounts in one post |
|---|---|---|---|
| Free | Facebook **or** Instagram | **1** (owner chooses which) | 1 |
| Starter | Facebook, Instagram, Google Business Profile | no limit | 1 (the same post can be published again to another account separately) |
| Growth | All: Facebook, Instagram, WhatsApp, YouTube, Google Business Profile | no limit | 2 |
| Premium | All | no limit | 4 |

Plan data: `billing_plans.allowed_channels`, `billing_plans.max_connected_accounts` (migration `20261122083040_plan_channels.sql`). Checked on the server:
- **Connect** (`/api/social/[connector]/connect` and callback, WhatsApp signup): channels outside the plan are refused; on Free the owner picks "Facebook Page" or "Instagram" first (the choice travels in the signed OAuth state) and only that account is saved, even though the Meta login returns both; no new account once the slot is used (reconnecting the same account is always allowed). Helpers: `lib/billing/channels.ts` (`acceptNewAccounts`, `freeSlots`).
- **Publish** (`createPublication`): channel must be in the plan; on plans with an account limit only the earliest connected accounts are usable (e.g. after moving down to Free) (`usableAccountIds`).
- **Pages**: accounts page shows the Free choice, the limit, and "Available on: <plans>" (from plan data) for other channels; the publish page shows out-of-plan accounts disabled; pricing lists channels and connected accounts.

Tests: unit `plan-channels.test.ts` (6); pgTAP `plan_channels.test.sql` 4/4 on the live database; E2E `plan-channels.spec.ts` (Free: choose Instagram → only Instagram saved, limit shown, typed connect links refused, pricing lines); analytics updated (Free connects the Facebook Page only); the full `publishing.spec.ts` now runs on a temporary Premium subscription (`E2E_PLAN=premium`, README) — 8/8, including one post to Facebook + Instagram at once.

## Premium Autopilot (owner's decision, 2026-11-22)

**What the owner sees.** Menu → **Autopilot** (Premium; other plans see what it is and which plan has it). Settings: turn on, accounts (Facebook / Instagram, up to the plan's accounts per post), post time (India time), and the owner's own offers and prices (used word for word). Every Monday the week's **5 posts** are prepared; the dashboard and the bell say "N posts are ready for your approval". Each post shows its date, idea (festival or shop idea), poster and caption, with **Approve / Change / Skip**, and **Approve all**. Approved posts are scheduled on the chosen accounts at their planned time. WhatsApp: "Coming soon" until WhatsApp Business is set up.

**Rule change (owner-approved).** AI normally runs only on a tap. Autopilot is the one exception: only for plans with `autopilot_posts_per_week > 0` and only when the owner turned it on. **Nothing is ever published without the owner's approval of that post.** Recorded in CLAUDE.md.

**How it works**
- Plan data: `billing_plans.autopilot_posts_per_week` (Premium 5, others 0). Migration `20261122085946_autopilot.sql`: `autopilot_settings` (owner RLS; the weekly marker can only be set by the generator), `autopilot_posts` (owner can only read and record one decision PENDING → SCHEDULED/SKIPPED; created only by the generator), secret-gated `autopilot_due` / `autopilot_begin` / `autopilot_save`, and an hourly pg_cron tick that calls the app only when a shop is due this week.
- Generator `POST /api/autopilot/run` (server secret, public route for the scheduler): for each due shop, slots on Mon/Tue/Thu/Fri/Sat at the chosen time still ahead (`plannedSlots`), ideas = the week's festivals then shop-category ideas (`weekIdeas`), one AI call per post with the owner's offers as the offer (owner facts kept), credits reserved → committed for posts made / released for failures, posts saved as DRAFT content + `autopilot_posts`. Runs once per week per shop; no retries.
- Approve: the browser draws the poster (same template code) from the post's own text; the server checks it (1080×1350), stores it, marks the content Ready and calls the normal `createPublication` (scheduled, every chosen account, per-plan rules), then records the decision with the job ids. Missed times are scheduled 30 minutes ahead.
- **Bug found by the tests and fixed:** the generator route was behind the login redirect (`proxy.ts`), so the scheduler (no session) would have been sent to the login page and nothing would have been prepared in production; it is now a public route that checks the server secret itself (unit test added).

**Tests.** Unit `autopilot.test.ts` (7): Monday weeks, slot times in India time, past/too-close slots skipped, festivals first, idea text in the shop's language and only Post/Offer/Festival, settings validation, texts in mr/hi. E2E `autopilot.spec.ts` (3, mock AI + mock Meta, temporary Premium subscription, generator called with no session and a fixed clock): turn on → 5 drafts with the owner's offer and 5 AI credits used → once per week → dashboard link → approve (poster + Facebook + Instagram scheduled at the planned time) → skip → approve all (8 jobs); security (other owner sees nothing, cannot decide, decisions cannot be undone, owners cannot create posts or reset the marker, secret needed); non-Premium sees the plan. pgTAP `autopilot.test.sql` 12/12 on the live database (rolled back): Premium-only plan data, owner settings, marker not settable by owners, other businesses refused, secret required, due list, once-per-week reservation, save as draft, credits committed/released, isolation, decisions final.

## Autopilot reels (2026-11-30)

**What the owner sees.** Autopilot settings have **Include a reel each week** (on by default). In the week's list, one card is marked **Reel** and shows the reel preview instead of a poster, with "Approve makes the video on this phone (keep the page open), then schedules it as a Reel. To add your voice first, tap Change." **Change** opens the reel's storyboard (edit scenes, add pictures, make a voiceover, or make the video there). **Approve** (or Approve all) makes the MP4 on the phone when there is none yet, then schedules it like the other posts.

**How it works.** `reelSlot()` picks the post: the first everyday shop idea from the third post on (festival posts stay posters), else the last post. The generator asks the AI for REEL copy for that post (same single call and credit) and builds the storyboard with `buildStoryboard()` (no AI); `autopilot_save` stores it on the reel. Approving a reel: the browser renders the saved storyboard (`renderReel`, with the saved voiceover if any), uploads it through the normal reel video actions (server checks the MP4), then `approveAutopilotPostAction` publishes the reel's current VIDEO asset with `createPublication` (scheduled, Reels on Facebook/Instagram). Without a video the server refuses ("Make the reel video first"). Reel captions use the hook and script (`defaultCaption`).

**Safety fix.** Running the Autopilot E2E against a local server prepared 5 mock posts (and used 5 AI credits) for a real Premium shop, because local servers share the production database and the generator processes every due shop. The rows were deleted, the 5 credits released and the shop's weekly marker restored right away (its real posts were untouched). Test mode (`AUTOPILOT_TEST_CLOCK=1`, never production) now prepares only the shop named in the request (`businessId`); without one it prepares nothing.

**Tests.** Unit (+3): reel slot choice, reel caption, setting default. pgTAP `autopilot_reels.test.sql` 5/5 on the live database (rolled back). E2E `autopilot.spec.ts` 3/3 on Premium: 5 drafts with exactly one REEL (third post) with a storyboard → reel card → Approve all makes its video (silent, 720×1280) → both reel jobs publish that video as `media_kind: video`.

## Carousels, several photos at once, native voices (owner's request, 2026-12-04/05)

The owner asked for three things: carousels, uploading several photos where only one could be chosen, and more male and female voices that speak Marathi, Hindi and English natively. More languages (Gujarati, Bengali, Tamil and other major Indian languages) come in a later phase; none were added now.

### 1. Carousels

**What the owner sees.**
- New content type **Carousel** ("Several slides people swipe through on Instagram and Facebook"). It shows in the composer and the content form like the other types (`CONTENT_TYPES`, `QUICK_CREATE_TYPES`).
- **AI copy.** The AI writes a cover line, **3–6 slide points** (one per line, editable), a caption up to 1,200 characters, a call to action and hashtags (`OUTPUT_SPEC.CAROUSEL`, field `slide_points`).
- **Make carousel** on the content page opens the editor (`/dashboard/content/[id]/carousel`). It starts with:
  - a cover with the headline and the owner's price or offer as badge, plus any owner facts no slide shows yet;
  - one slide per point;
  - a closing slide with the call to action.
- **Editor.** A full-size preview with previous/next, and a strip of small slides. The owner can:
  - tap a slide to edit its text, details, badge and call to action;
  - move a slide left or right, or remove it;
  - use **Add slide**, or **Add photos as slides** (several photos at once, each becomes a slide);
  - give any slide a picture (own, AI, stock);
  - choose the design (the poster templates) and the size: 4:5 or 1:1;
  - set the shop name and contact line once for every slide.
  - Limits: 2 to 10 slides. An empty slide is pointed out before saving.
- **Save carousel.** The browser draws each slide at full size with the poster drawing code and uploads them one by one ("Saving slide 3 of 7…"). The page then returns to the content page, which shows the slide row ("7 slides · 4:5"). Each slide opens as a normal saved picture.
- **Cost.** The whole carousel counts as **1 saved poster** (`media_export`). **Edit carousel** re-opens the saved slides; saving again makes new slide files and removes the old ones.
- **Publish.** The saved carousel is the first picture choice ("Carousel · 7 slides"), and the preview can be swiped.
  - Instagram: one carousel post with every slide.
  - Facebook: one post with all slides as photos.
  - WhatsApp and Google Business Profile: only the cover (the form says so).

**How it works.**
- **Database.** Migration `20261205035234_carousel.sql` adds:
  - `CAROUSEL` in both content-type checks;
  - `content_items.carousel` (jsonb object with 2–10 `slides`, at most 24 KB, CAROUSEL items only; owner-only through the existing RLS);
  - `publishing_retry_job(p_secret, p_job_id, p_media_url, p_carousel_urls jsonb default null)`, which replaces the 3-argument version. Signed-in only, not anon; still callable with 3 named arguments.
  - The follow-up `20261205035253_carousel_retry_check.sql` makes the retry refuse a missing, wrong-length or non-text slide list (`publishing:media_not_found`).
- **Slides.**
  - Each slide is a `POSTER` asset (`TEMPLATE_RENDERED`, `metadata.kind = 'carousel_slide'`), stored in the owner's folder like a poster.
  - `saveCarouselSlide` checks the session, rate limit (`carousel_slide`, 60 per 10 min), that the item is a carousel, the picture's owner, the file content and the exact 1080×1350 / 1080×1080 size.
  - Slides are hidden from the media library and from the content's poster list (`listMediaAssets`, `listMediaForContent`). They are shown only through the carousel.
- **Saved record.**
  - `saveCarousel` validates with `saveCarouselSchema` (2–10 slides, text or picture on each, unique slide files), then runs inside `withUsage('media_export')`.
  - `saveCarouselRecord` (`lib/services/carousel.ts`) accepts only READY carousel-slide assets of this owner and this item, stores the ordered list and removes unused slides and files.
  - A failed save removes the slides it made (`discardUnusedSlides`, which never touches the saved carousel).
- **AI.** `slide_points` is an array in the model's JSON schema. It is stored as newline text, and `normalizeSlidePoints` keeps 1–6 lines, strips bullets and numbers (also Devanagari) and shortens lines over 90 characters. Prompt: `TYPE_INSTRUCTIONS.CAROUSEL` in `services/ai/prompts.ts`.
- **Publishing.**
  - The server takes the slides from the saved record, never from the browser. A carousel is sent only when the chosen picture is the saved cover.
  - Each extra slide gets its own publishing copy and signed link (`carousel_paths` in the job metadata). The copies are removed on cancel and on failure, and re-signed on **Try again**.
  - Meta provider: Instagram child containers (`is_carousel_item`) → `CAROUSEL` container → poll → `media_publish` (an unfinished container is checked again later, never made twice). Facebook: unpublished `/photos`, then one `/feed` post with `attached_media`.
  - One publishing credit per post, as before.

**Tests.**
- Unit `tests/unit/carousel.test.ts` (20): AI spec, slide-point clean-up, prompt, mock, defaults and facts, reorder, saved-record round trip, validation, Meta Instagram carousel (with retry and failure) and Facebook multi-photo, single photos unchanged.
- `config-sync` reads the newest content-type constraints.
- pgTAP `carousel.test.sql` 15/15 on the live database (rolled back):
  - the type, and carousels only on carousel content;
  - 2–10 slides, object shape;
  - another owner can neither see nor clear it;
  - no anon execute, old 3-argument retry gone;
  - a retry cannot change the slide count or turn a single picture into a carousel, and a carousel retry stores the fresh links.
- E2E `tests/e2e/carousel.spec.ts` (Free plan, mock providers, 3/3):
  - AI points → 5 slides → edit, move, 2 photos at once → 7 slides; an empty slide is refused; 1:1/4:5.
  - Save uses exactly 1 saved poster. 7 slide files match the record; the content page shows the row without sideways scrolling. The library shows only the 2 photos.
  - Re-open, remove one, save: 6 new slides, old ones gone, 1 more credit.
  - Publish to Instagram: carousel chosen by default, 6 slides in the preview. The mock fetched all 6 as JPEG and answered with a carousel post; 1 publishing credit.
  - Other content types get the "carousels are made from carousel content" card; another owner gets "not found" on the editor, content and publish pages and reads nothing through the API.
- Found by the E2E run and fixed: on a phone the slide row stretched the content page's side column (the column now has `min-w-0`).
- Whole E2E suite re-run on the Free plan: everything passes. Billing 6/6 ran with the temporary `mock_webhook_secret` (deleted right after). Media 7/7 passed. Premium publishing 9/9 (posting, schedule, cancel, retry, WhatsApp) ran on a temporary test Premium that went away with the test shop.
- Three test lookups were out of date and were fixed in the tests (the app was right):
  - the open scene repeats its time in the header;
  - "Play" also matched the new "Play sample" buttons, and "Male voices" also matched "Female voices";
  - the pricing page no longer shows "not final yet", because paid prices are final.

**Owner check.** Real Instagram/Facebook carousel posting needs one live try from the owner's shop (the API calls are covered by unit tests with Meta's documented responses).

### 2. Several photos at once

- Every **Upload photo** button now accepts several photos. This covers the media library, the picture picker of posters, reel scenes and carousel slides, and **Add photos as slides**.
- Up to **10 at a time** (`UPLOAD_BATCH_MAX`, `lib/config/media.ts`). Each photo is still sent and checked on its own (`lib/media/upload-photos.ts`), because Server Actions take at most 4 MB.
- Progress: "Uploading 2 of 5…". The result is one message: "5 photos uploaded.", or "3 of 5 photos uploaded." with the first reason, plus "Up to 10 photos at a time: choose the rest again." when more were chosen. One bad photo does not stop the others.
- In a picker, the first uploaded photo is selected.
- Tests: unit `upload-photos.test.ts` (4): order and progress, a failure in the middle, the 10-photo cap, the messages.

### 3. Native voices for the reel voiceover

- **The voices.** The owner wanted voices that speak Marathi, Hindi and English natively (like Sarvam's own voice models). Sarvam's **Bulbul v4 Flash** has voices made for one language each. The panel now offers, for the reel's language:
  - Marathi: 5 female, 3 male;
  - Hindi: 5 female, 5 male;
  - English: 5 female, 5 male.
  - Each voice shows its style ("Lively, for reels", "Advert style", "Friendly talk", "Calm, clear", "Storyteller", "News reader", "Social media", "Warm, helpful") and a free **▶ sample**. The samples are 28 short MP3s in `public/voices/`, made once with the same voices, so playing one costs nothing.
- **Where they are defined.** `VOICES` in `lib/config/voiceover.ts`: our id, model, speaker, name, gender, style and language.
- **Language rule.** A native voice only reads its own language. The server refuses any other pairing (`voiceFitsLanguage`), and the browser sends only the item and the voice id.
- **Older voices.** Priya and Rahul (Bulbul v3) are kept as hidden voices, so existing voiceovers still read back.
- **Male/female labels were measured, not guessed from names.** Median pitch of each sample:
  - female voices 193–308 Hz;
  - male voices 92–142 Hz.
- **Price.** Bulbul v4 Flash costs ₹2 per 1,000 characters (v3: ₹3).
- **No change to the database or the limits.** It is the same `voiceover` feature and credits.
- **Tests.** Unit `voiceover.test.ts` covers native voices per language, refusing a voice in another language, the Sarvam request with the voice's own model, and the samples on disk. E2E `media.spec.ts` covers the voiceover with a native voice, then a second voice.

## Voice recommended for the language of the lines (owner's request, 2026-12-05)

The owner asked that the voiceover picker recommend a voice that suits the content the owner wrote: Marathi, Hindi or English ("हे voice recommended आहे, हे use करा").

- **Which language.** The server reads the SAVED voiceover lines (`voiceoverText()`) and works out their language with `detectTextLanguage()` (`lib/utils/text-language.ts`). It is pure and local: no service, no AI, nothing sent anywhere.
  - Latin letters only: English.
  - Devanagari: Marathi or Hindi, by common words and letters only one of them uses. Marathi signs: ळ, ॲ, आहे, आणि, नाही, द्या, फक्त, -साठी, -मध्ये, -च्या… Hindi signs: है, में, और, नहीं, आइए, करें, nukta letters (ज़, फ़)… English words inside Devanagari lines are normal, so Devanagari wins once it is a real part of the text.
  - Mixed lines go by most of the text.
  - When it cannot tell, the reel's language is used (`voiceoverLanguage()`, `lib/media/voiceover-text.ts`). Devanagari lines in an English reel use Marathi.
- **The picker.**
  - It shows the native voices of that language.
  - One female and one male voice are marked **★ Recommended**, listed first, and the female one is pre-selected:

    | Language | Female | Male |
    |---|---|---|
    | Marathi | Ishita | Nilesh |
    | Hindi | Ritu | Sunny |
    | English | Ritu | Sunny |

    They are the "reels"/"social" styles where a language has them; Marathi has none, so its friendly conversational voices are used. The flag is `recommended` in `VOICES`.
  - A note above the voices says "Your voiceover lines are in मराठी. Use a voice marked “Recommended”…". When the lines are in another language than the reel's setting, it adds "The reel is set to हिन्दी, but the voice follows the language your lines are written in (मराठी)."
  - The panel resets when the language of the saved lines changes.
- **Safety unchanged.**
  - The same server-side language is used to check the chosen voice (`voiceFitsLanguage`) and to make the voiceover (`generateVoiceover`, `languageCode`), so a native voice still only reads its own language.
  - The browser sends only the item and the voice id.
  - The stored record's `language` is the language the lines were read in.
- **Texts** in English, Marathi and Hindi: `voiceover.recommended`, `voiceover.suggest.lines|reel|differs`. Updated: `voiceover.body`, `voiceover.voiceHint` and `voiceover.error.voiceLanguage`.
- **Tests.**
  - Unit `voiceover.test.ts` +5: Marathi, Hindi and English lines; the two nukta spellings; mixed lines; the fallback; one recommended female and male voice per language, first and pre-selected. 354 unit tests in all.
  - E2E `media.spec.ts` 7/7 (Free plan, mock voice):
    - One Marathi line among Hindi lines: Hindi voices, Ritu and Sunny recommended, `hi-ritu` saved with language `hi`.
    - All lines rewritten in Marathi in a Hindi reel: the note, Marathi voices, Ishita and Nilesh recommended. The `mr-nilesh` voiceover is saved with language `mr` and replaces the old file.
- **No database change.**

## Carousel swipe, Marathi/Hindi photo search, AI limit message (owner's request, 2026-12-05)

The owner sent screenshots of the carousel editor and the free photos for a shop and asked for four things.

- **Swipe the slide on the picture** (`components/media/carousel-editor.tsx`).
  - The Previous/Next buttons under the preview are removed. The preview follows the finger (pointer events, `touch-action: pan-y` so the page still scrolls up and down) and changes slide when it moves more than 60 px (or a fifth of its width). At the first and last slide it only gives a little. The new slide slides in (220 ms; none with reduced motion).
  - The preview is a focusable `carousel` group named "Slide n of m"; the left/right arrow keys change slides. The dots are buttons ("Go to slide n", current one marked, an empty slide's dot in red). A line under the dots says to swipe.
- **Add buttons under Save.** **Add slide** and **Add photos as slides** sit right under **Save carousel**. The list of all slides is folded into **All slides (n)**; open, it shows the strip to jump to a slide. Moving and removing a slide stay in the slide's own card.
- **Free photos in Marathi and Hindi.**
  - Pixabay understands only English. Pinterest was looked at: it has no API for using its pictures in other apps, and the pins are other people's pictures, so it cannot be used.
  - A search in Devanagari is translated to English on the server before Pixabay is asked: `searchWordsInEnglish()` (`services/translate/service.ts`) → `getTranslateProvider()` (`services/translate/`, Sarvam Translate `mayura:v1`, the same `SARVAM_API_KEY` as voiceovers, ₹2 per 1,000 characters, so a few paise a search). Marathi or Hindi is told to Sarvam when `detectTextLanguage()` can tell, otherwise it detects it. Only the search words are sent. Results are cached 30 days; no retries; 10 s timeout. Only plain lowercase English words are kept (`cleanSearchWords()`).
  - English searches are never sent anywhere. If translation is off or fails, the owner's own words are searched, as before.
  - The grid says "Photos for “diwali lamps”…" so the owner sees what was searched. The search box invites Marathi/Hindi words.
- **Broken pictures in the grid.** Pixabay's picture links expire after 24 hours, and a cached result can be older than that once while it refreshes. A cached result older than 20 hours (`STOCK_LINKS_MAX_AGE_MS`) is now searched again (cache key `stock-search-v3`). A picture that still fails to load falls back to Pixabay's small preview (`thumbUrl`), then is hidden.
- **"Too many requests" on AI photos.**
  - Vercel's logs showed Google refusing image generation with quota "limit: 0" on the key's free tier. Waiting does not help; it needs billing on the key's Google AI Studio project. AI video clips need the same.
  - Such a refusal is now its own error (`quota_exceeded`, Gemini "limit: 0", OpenAI `insufficient_quota`, Sarvam 402): "This AI feature is paused for now… Nothing was taken from your plan." Other 429s keep the "wait a minute" message. Credits are released as before.
- **"मिळ_ते"**: the AI wrote a real `_` inside a Marathi word. `tidy()` now joins Devanagari letters split by `_` (hashtags are left alone). Already saved text is not changed.
- **Tests.**
  - Unit: `translate.test.ts` 10 (Sarvam request and errors, word cleaning, provider choice, only Devanagari translated, fallbacks, stock search with translated words, stale re-search, small previews, texts in 3 languages); `ai.test.ts` +2 (quota vs rate limit, `_` cleanup). 366 in all.
  - E2E (mock providers, Free plan): `carousel.spec.ts` 3/3 (no arrow buttons, swipe at the edges and in the middle, arrow keys, dots, folded list, Add slide under Save); `media.spec.ts` 8/8 (search "दिवाळी दिवे" shows "Photos for “diwali lamps”", English search unchanged; expired links fall back or are hidden).
- **No database change.** New server variable `TRANSLATE_PROVIDER` (unset = Sarvam when `SARVAM_API_KEY` is set; `mock` for tests, refused in production).

## AI video in parts (owner's request, 2026-12-05)

The owner explained that one 8-second AI video made straight from the whole storyboard comes out poorly: a 20–30 second reel does not fit in 8 seconds. They asked that AI first rewrite the owner's content for the AI video, part by part, each part fitting about 8–10 seconds; make the first part; then ask the owner to make the second, and so on. This replaces "One AI video for the whole reel" (Reel round 2).

- **Parts of whole scenes.** `splitIntoParts()` (`lib/media/ai-video-parts.ts`, pure) splits the SAVED storyboard into as few, as even parts as possible, each at most 10 seconds (`AI_VIDEO_PARTS.maxSeconds`) of whole scenes. A single longer scene is a part of its own. Examples: 9 s → 1 part, 20 s → 10 + 10, 24 s → 8 + 8 + 8. At most 8 parts.
- **Step 1: AI writes the parts** (one tap, **Write AI video parts**, 1 AI writing credit through `withUsage('ai_text_generation')`).
  - `writeAiVideoPlan()` (`lib/services/ai-video.ts`) sends the business context, the reel and, per part, only that part's saved scenes (on-screen text, voiceover, "what to show") to `writeVideoParts()` (`services/ai/service.ts`) — the one AI entry point besides `generateMarketingContent()`. One call, no retries, metadata-only logs.
  - The prompt (`VIDEO_PARTS_RULES`, `buildVideoPartsPrompt()` in `services/ai/prompts.ts`) asks for one shared look and, per part, an English direction for the video AI (40–90 words, one or two shots, visuals only: no words, prices, logos or invented offers) and a short summary for the owner in the reel's language. The owner's text is data, not instructions. `normalizeVideoParts()` (`services/ai/output.ts`) checks there is exactly one result per part and trims each to one line within its limit. Gemini: JSON schema output, temperature 0.7.
  - The parts are saved in `content_items.ai_video_plan` (migration `20261205090910_ai_video_parts.sql`: JSON object with 1–8 parts, at most 16 kB, reels only; the existing owner RLS applies). Each part has an id, its scene ids, its planned start/end, the summary and the direction. The plan also stores `storyboardKey()` of the storyboard it was written from.
- **Step 2: one part at a time.** The panel lists the parts ("Part 1 · 0–4 s · scene 1" and the summary). The next part to make is highlighted. **Make part n video** → confirm → `startAiClip()` with `buildPartClipPrompt()` (`services/video/prompts.ts`: "part n of m", subject, setting, the shared look, this part's direction, camera and the old rules: no words, brands or offers). One `ai_video` credit per part (released when it fails, is blocked or goes stale). When it is ready the page says "Part 1 video is ready. Now make the video for part 2.", and after the last one "All parts' videos are ready."
  - One video is made at a time per reel. A part has one current video (**Make part n again** replaces it, **Remove AI video** removes it; the credit is not given back).
  - The browser sends only the reel and the part id; the direction is read from the saved parts on the server.
- **When the storyboard changes** after the parts were written (scene order, times, texts or "what to show"), `storyboardKey()` no longer matches. The panel asks to **Write the parts again**, the Make buttons are off, and the server refuses to make a part's video from old parts (`aiVideo.error.partsOld`). Writing the parts again removes the parts' old videos (the owner is asked first when there are some).
- **Playback.** A part's video plays only behind that part's scenes without a picture of their own (`sceneBackgrounds()`: scene picture → part video → shop photos). It is stretched over the part's real time in the reel (the voiceover can make scenes longer), never slower than 0.75×, and then holds its last frame (`clipSpan()`, `clipRate()`, `clipTime()` in `lib/media/reel-timeline.ts`). The same timing is used in the preview (play/pause, speed and drift correction per video) and in the MP4 made on the phone. Autopilot reels use the same part videos.
- **Texts** in English, Marathi ("भाग") and Hindi ("हिस्सा"): `aiVideo.parts.*` (19 keys), `aiVideo.error.busy|writeFirst|partsOld`. Updated: `aiVideo.title|description|confirmTitle|confirmBody|confirm|removeTitle|removeBody|error.blocked`, `reel.aiVideoUsed`. Removed: the whole-reel texts.
- **Fixed on the way:** after a failed or refused video the panel's "AI videos left" number goes back up (the credit is released); the "now make part n" message no longer depends on the page refresh arriving before the owner's next tap.
- **Cost.** 1 AI writing credit per (re)write + 1 AI video per part. A 30-second reel is about 3–4 parts; Premium has 12 AI videos a month.
- **Tests.**
  - Unit `ai-video.test.ts` (rewritten) and `owner-ux.test.ts`: `splitIntoParts` (examples and a 200-run property check: whole scenes in order, ≤ 10 s unless one scene, as few parts as possible), `storyboardKey`, the parts prompt, `normalizeVideoParts`, the mock and Gemini writers, `buildPartClipPrompt`, clip span/speed/time, backgrounds with part videos, the schemas (browser sends only the reel and part). 373 unit tests in all.
  - pgTAP `ai_video.test.sql` 16/16 on the live database (rolled back): the owner saves parts on a reel; a post cannot store parts; 0 or 9 parts are refused; another owner can neither see nor change them.
  - E2E `ai-video.spec.ts` 2/2 (mock AI and video, temporary test Premium subscription removed with the test shop): the writer fails → not charged; parts written (2 parts of a 12 s reel, 1 writing credit); part 1 made → "now make part 2"; part 2 refused by the video AI → not charged, credits number restored; storyboard changed → stale, Make off, written again (old videos removed); part 1 and part 2 made → both play in the preview, one video per part with its `part_id`; the reel MP4 is made with them; removing part 2's video; the publish page offers only the reel video. Free plan: Premium note only; another owner cannot read the parts or the videos. `reel-video.spec.ts` 3/3 on the Free plan (preview and MP4 unchanged).
- **Live check on production (2026-12-05, e2e test shop, temporary Premium removed after).** AI wrote 3 good parts for a 20-second Marathi reel (Gemini, ~2 s, 1 writing credit: English directions with camera, light and "no text"; Marathi summaries; one shared look). Making part 1 was refused by Google: the key lists no Veo model and `veo-3.1-lite-generate-preview` is "not found" (no paid tier). Nothing was charged.
- **"Paused" message (owner's request, 2026-12-05).** The owner saw "AI is not set up yet. Please contact the administrator." When the video AI is not open for the app's key (`not_configured`) or its limit is used up (`quota_exceeded`), the panel now says "AI video is paused for now. Nothing was taken from your plan. Please try again later." (`aiVideoErrorMessage()`, `lib/ai/error-messages.ts`; `aiVideo.error.paused` in English, Marathi and Hindi), at start and while checking. Unit +3 (376 in all).
- **AI video in production needed billing** on the Gemini key's Google project (the free tier has limit 0). The owner turned billing on and saved a new key; Google still refused Veo, because Veo itself had been shut down on the Gemini API. Solved below.

### Video model: Gemini Omni Flash (2026-12-05)

- **Why.** With billing on and a new key, Google still answered "not found" for every Veo model. Google shut Veo down on the Gemini API on 2026-10-22; its replacement there is **Gemini Omni Flash** (`gemini-omni-1.2-flash`), reached through the **Interactions API** (`POST /v1beta/interactions`). The SDK's `generateVideos` now works only on Vertex AI, so the app calls the REST endpoint directly with the same `GEMINI_API_KEY` (in a header, never in a URL or a log).
- **Provider** `services/video/providers/omni.ts` (`OmniClipProvider`, replaces `veo.ts`):
  - `start()`: one background interaction (`background: true`) with `response_format: { type: 'video', aspect_ratio: '9:16', resolution: '720p', duration: '<n>s' }`. One request per tap, no retries.
  - `check()`: reads the interaction once per poll (`in_progress` → not done; `failed`/`cancelled` → blocked / paused / unavailable from Google's reason; `completed` → the video from `steps[].content[]`, inline base64 or a file link fetched with the key header). A finished interaction with no video logs Google's own text and counts as blocked or empty.
  - Refusals: free tier / no billing → `quota_exceeded` (owner sees "paused", nothing charged); safety → `blocked`; others through `toAIError()`.
- **Each part's video is as long as the part** (`partClipSeconds()`, 3–10 s) instead of a fixed 8 s, so a short part costs less. The confirm box says how many seconds will be made (`aiVideo.confirmBody` with `{seconds}`); the plan list says "AI videos (up to 10 s)". Omni has no negative prompt, so the "avoid" list is a rule inside the prompt, and the prompt asks for soft ambient sound only (no speech): the clip plays muted behind the scenes anyway.
- **Config.** `VIDEO_PROVIDER=omni|mock` (unset → `omni` when `GEMINI_API_KEY` is set; `veo` is no longer accepted), `VIDEO_MODEL` (default `gemini-omni-1.2-flash`). `lib/config/ai-video.ts`: `AI_CLIP` 3–10 s, 9:16, 720p.
- **Cost.** Omni Flash 720p is paid tier only, about US$0.07 a second: up to about ₹60 for a 10-second part (an 8-second part about ₹48). Premium has 12 AI videos a month; the limit is plan data and can be changed without code.
- **Tests.** Unit 379 (`ai-video.test.ts`: request shape and headers, 30 s → `10s`, free tier → paused, 429 → busy, 404 → not configured, in progress / completed / failed → blocked, paused, unavailable, empty; `partClipSeconds`; config chooses Omni and refuses `veo`). E2E `ai-video.spec.ts` 2/2 (mock, temporary test Premium removed after). Lint, typecheck and build clean.
- **Live check on production (release `27e3a7d`, e2e test shop, temporary Premium removed after).** AI wrote 3 parts for a 20-second Marathi reel (0–8 s, 8–12 s, 12–20 s). **Part 1's video was made by Gemini Omni Flash in about 37 seconds**: 8 s, 720×1280 H.264 (passes `checkClipVideo()`), cashews pouring into a steel bowl and then scooped from a glass jar on a shop counter with diyas, no words or prices. The page said "भाग 1 चा व्हिडिओ तयार आहे", the preview played it behind scenes 1–2, and the panel showed "11 of 12 AI videos left this month" (1 writing credit, 1 AI video used). The clip, the test shop and the temporary Premium were removed after.
- **Full reel live check on production (2026-12-05, e2e test shop, temporary Premium removed after).** Same 20-second Marathi reel, everything through the app: AI wrote 3 parts (8 + 4 + 8 s, 1 writing credit); each part's video by Omni Flash in about 40 s (one tap each); the Marathi voiceover (Sarvam, recommended male voice, the owner's lines word for word); then the reel MP4 made in the browser in about 2 minutes: 20 s, 720×1280 H.264, the part videos behind their scenes, the typed Marathi texts, the shop name and the voice (speech until 18.3 s). Usage: 3 AI videos, 1 voiceover, 1 AI writing. The test browser (Chromium) has no AAC encoder, so that file's sound is Opus, as designed. Chrome on a phone gives AAC for Instagram. The first attempt stopped because of a mistake in the test script (it took Next.js's empty route announcer for an error), and its cleanup removed 3 paid part videos. The script now keeps everything on failure and resumes. The second attempt met the app's own burst limit on part 3 (5 per 30 minutes), which led to the change below.
- **Burst limit raised to 10 per 30 minutes (owner's decision, 2026-12-05).** The `ai_video` limit (5 per 30 minutes per owner, `lib/config/rate-limits.ts`) dated from one clip per reel. With parts, a 60-second reel has 6–8 parts, so an owner would meet "too many tries" before finishing. It is now 10, enough for every part of the longest reel (8) plus a couple of remakes; the monthly plan limit (Premium 12) still caps the spend. Unit test: the limit is at least `AI_VIDEO_PARTS.maxParts`.
- **Noted.** "Festive" in the shared look once gave a Christmas tree in the background of part 1. If the owner wants, the look and the prompt can say "Indian festival (Diwali)" explicitly.

## Installable app and premium colours (owner's request, 2026-12-05)

The owner tried to install Dukaan Sathi from Chrome on Android: "Install — This app cannot be installed", only "Create shortcut". They also asked to make the buttons and the rest of the app colourful without losing its premium feel.

- **Why it could not be installed.** The web app manifest had `display: 'browser'` (chosen on 2026-12-04 so that sign-in and payment pages stayed in the normal browser). Chrome installs only apps that open in their own window (`standalone`, `fullscreen` or `minimal-ui`); with `browser` it offers just a shortcut.
- **Fix** (`app/manifest.ts`): `display: 'standalone'`, `id` and `start_url` `/dashboard`, `scope` `/`, portrait, `background_color` and `theme_color` in the logo's green (`BRAND_COLORS`, `lib/config/site.ts`), categories, and **maskable icons** (`public/brand/app-icon-maskable-192.png` / `-512.png`, logo inside the safe circle on full green) next to the existing `any` icons, so Android's circle or rounded-square mask never cuts the logo. Facebook/Google sign-in and other sites open inside the app window with a small bar and come back; Razorpay's payment window is part of the page. Menu install needs no service worker (Chrome 108+ on Android), so none was added (no cache that could serve old pages).
  - `app/layout.tsx`: browser bar / status bar colour in the logo's green; `appleWebApp` (iPhone home screen opens in its own window with the app name). Razorpay's checkout colour uses the same green.
  - Checked with Chrome's own installability check (DevTools protocol `Page.getInstallabilityErrors`): no errors on the local build and on production.
- **Colours from the logo** (`app/globals.css`): deep green `#023f2e` and saffron `#fe9f07` on warm ivory. New tokens: `--primary` emerald (light `#0b6447`, dark `#3ccf98`) with `--primary-from/-to` gradients and a soft green glow; `--accent` saffron with `--accent-from/-to`, `--accent-ink` (dark text on saffron); `--brand` (logo green); `--violet`, `--sky`, `--gold` soft hues; `--card-shadow`. Dark mode is its own deep green-black palette, not an inverted one. Every text/background pair keeps WCAG AA (4.5:1) in light and dark (checked); the analytics bar colour was re-validated for both modes.
  - Utilities: `gradient-primary`, `gradient-accent`, `gradient-progress`, `gradient-border`, `shadow-card`, `shadow-primary`, `shadow-accent` (each over a solid colour).
  - **Buttons** (`components/ui/button.tsx`): primary = emerald gradient with a soft glow; new `accent` variant = saffron gradient with dark text for the one main action (composer "Make", "Create free account"); secondary = white with a green hover.
  - **Cards** get a soft layered shadow. **Phone header** in the logo's green with the light-letter logo (`Logo onDark`), matching the installed app's status bar. **Bottom tabs**: the active tab sits in a soft green pill. **Menu**: active item in the green gradient; the shop's initial in a saffron coin.
  - **Dashboard**: welcome banner in the logo's green with a saffron glow and the shop name on a saffron chip; the composer has a green-to-saffron gradient border and a saffron Make button.
  - **Content types have their own colours** (`CONTENT_TYPE_TONES`, `lib/config/content.ts`; classes in `components/ui/tone.ts`): post indigo, offer saffron, poster rose, reel violet, carousel sky, WhatsApp green, festival gold, other slate. Used on the Create choices (icon tiles), composer chips, idea badges and type badges. Colour only decorates; every icon keeps its text.
  - Selected chips, calendar day, publishing tabs, range picker, language switch, plan and voice badges use the green gradient; progress bars run green to saffron; page titles have a short saffron underline; "Published" badge in saffron.
- **Tests.** Unit 379; lint and typecheck clean; build OK. E2E: `hardening.spec.ts` now checks `display: standalone`, `start_url`, `scope`, the four icons (`any` + `maskable`) and that each icon loads; full suite re-run on the local build with mock providers: 55 passed, 16 skipped (Premium-only and admin tests; their screens changed only in class names), 1 failed + 2 not run: the billing paid-flow test, because the temporary Vault `mock_webhook_secret` it needs was not set for this run (the only billing change is the checkout window's colour). Screenshots of 11 screens in light and dark before and after.

## Dashboard redesign (owner's request, 2026-12-06)

The owner asked for a mobile-first, premium and simple dashboard in Marathi, Hindi and English: five bottom tabs, a ready post on Home, quick publishing to Facebook, Instagram and WhatsApp, a week calendar with fixed posting times, an Inbox, and My Dukaan with the Brand Kit. Dark green `#023f2e` stays the main colour; tap targets are at least 44 px; every icon has a text label. Built in five stages; nothing is invented (numbers that do not exist yet say so).

### 1. Bottom tabs, Home, My Dukaan, Posts
- **Bottom tabs** (`DASHBOARD_NAV`, `lib/config/navigation.ts`): Home, Create, Calendar, Inbox, My Dukaan. Every other section opens from My Dukaan (`MORE_SECTIONS`); a section highlights the tab it belongs to (`activeTabFor()`), e.g. a content page → Create, Publishing → Calendar, Billing → My Dukaan.
- **Home** (`app/dashboard/page.tsx`, `lib/data/home.ts`): **Today's ready post**: the newest AI draft or ready post (festival, offer or product badge from `readyPostKind()`), with **Post now** (opens the publish sheet) and **Edit**. Autopilot posts are not shown here (they are approved on the Autopilot page). **This week**: posts made and published per day, likes and comments from the saved post checks (`sumEngagement()`; nothing, not 0, before the first check). **Reach** shows "Coming soon": Meta's reach numbers need the insights permissions.
- **My Dukaan** (`app/dashboard/my-dukaan/page.tsx`): **Brand Kit** (logo from the owner's own pictures, shrunk in the browser and checked on the server; main and second colour from presets or any `#rrggbb`; live preview), shop details, connected accounts, plan and billing, and links to every other section.
- **Posts** (`/dashboard/publishing`): **Scheduled**, **Published** and **Failed** tabs; **Try again** on failed posts (existing retry rules).
- DB: `20261206201312_brand_kit.sql` (`businesses.logo_asset_id` with a composite FK to the owner's own `media_assets`, `brand_primary_color`, `brand_accent_color`, `#rrggbb` checks).
- **Home**: **Post now** gets the wider column next to **Edit**, so "आता पोस्ट करा" / "अभी पोस्ट करें" stays on one line on a phone (it wrapped onto two lines in the Marathi screenshots).

### 2. Publish sheet
- `components/publishing/publish-sheet.tsx`, opened by **Post now** on Home and on the content page. Channels: **Facebook**, **Instagram** (the owner's connected accounts, plan rules unchanged) and **WhatsApp**.
- **Text written for each platform** (`adaptCaption()`, `lib/publishing/compose.ts`), from the saved copy and the owner's own details only: Facebook gets the full text with up to 5 hashtags, Instagram the full text with all hashtags (up to Instagram's limit), WhatsApp a short message (bold first line, the owner's offer and price exactly as typed, the call to action, the shop's name and phone, no hashtags). The owner sees and can edit each one before posting.
- **When**: **Now**, **Pick time** (India time) or **Next free slot** (the next weekly posting time without a post within an hour, `nextFreeSlot()`). WhatsApp is shared from the owner's own phone (WhatsApp share link), so it is always "now" and uses no publishing credit. **More options** opens the full publish page.

### 3. Calendar: week view and weekly posting times
- The calendar opens on the **week** (month view one tap away). Each day lists its posts and the owner's posting times; a free time links straight to scheduling at that time.
- **Weekly posting times** (`posting_slots`, `20261206203139_posting_slots.sql`): weekday (Monday = 1, India time) + time of day, at most 21 per shop (trigger), unique per day and time, RLS per operation, composite FK `(business_id, owner_id)`. Suggested evening times can be added in one tap. They never publish anything by themselves: they are used by **Next free slot** and shown in the calendar. Covering FK indexes in `20261206204807_redesign_fk_indexes.sql`.

### 4. Create: voice, drafts, chat-style changes, Brand Kit designs
- **Prompt box with voice** ("काय post करायचा?" / "क्या post करना है?" / "What do you want to post?"). The microphone button (`components/create/voice-button.tsx`) uses the phone's own speech recognition (Web Speech API) in the language chosen for the post (`SPEECH_LANGS`: `mr-IN`, `hi-IN`, `en-IN`) and adds what it hears to what is already written. Nothing is recorded or sent to Dukaan Sathi; phones whose browser cannot do this simply do not show the button. After **Make it** the owner lands on **Your drafts** with the new draft on top ("Just made") and its chat open; the composer's own toast says the post is ready.
- **Your drafts** (`lib/data/drafts.ts`): the owner's 6 newest drafts, read from the database, so they are the same on every phone; Autopilot drafts are left out. Each card (`components/create/draft-card.tsx`) shows the type, language, title and saved text, with **Open**, **Create poster** and **Change it with a message**.
- **Chat-style change below a draft**: the owner writes or says what should change ("make it shorter", "add Diwali wishes") or taps a quick change. `reviseDraftAction()` (`app/dashboard/content/ai-actions.ts`) checks the owner and that the item is a draft or ready post, then calls `generateCopy(..., { previous, instructions, revise: true })` → `generateMarketingContent()` inside `withUsage('ai_text_generation')` (one AI post per change, shown under the box). The prompt (`buildPrompt()`, `services/ai/prompts.ts`) sends the CURRENT VERSION and the OWNER'S CHANGE REQUEST: keep everything else, every fact and the language; never add a price, offer or fact that is not given. The new text is saved on the draft; **Undo** puts the earlier text back with the existing `saveContentCopy()` (no AI post used). No automatic retries. "Changing…" shows only while the AI call or the undo save runs; the page refresh after it (new AI-post count) happens in the background, so it never shows next to "Done" (found in the Marathi screenshots, checked in `experience.spec.ts`).
- **Poster designs in the Brand Kit** (`lib/media/poster-brand.ts`, `brandedLayout()`): every template keeps its shape and takes the shop's two colours. Light designs turn white tinted with the main colour (main colour on the footer and button, second colour on the offer badge); dark designs take the main colour as background and the second colour on the footer, button and badge. Text colours are chosen for contrast whatever the owner picked (unit-tested for all templates). The logo is drawn on a small white tile at the right of the footer; the footer text keeps clear of it (`layoutPoster({ hasLogo })`). In the poster editor **Use my brand colours and logo** is on when the owner has set a Brand Kit (custom colours or a logo) and can be turned off; **Change colours or logo** opens My Dukaan. The choice is saved with the poster (`metadata.brand`), so **Make another version** re-opens it the same way; posters saved before keep the template's own colours.

### 5. Inbox
- **Coming soon**, saying plainly what it will hold: Facebook and Instagram comments, Facebook and Instagram messages, and keyword auto-replies on Growth and Premium. No fake messages. It needs Meta's comment and messaging permissions (`pages_read_engagement`, `pages_manage_engagement`, `pages_messaging`, `instagram_manage_comments`, `instagram_manage_messages`) and Meta App Review of the app with a screen recording; those are requested only when the owner decides to build it.

### Tests
- Unit 402 (`redesign.test.ts`: tabs, Home numbers, posting times, captions per platform, Brand Kit colours readable on every template, logo placement and footer clearance, change-message rules; `ai.test.ts`: the change prompt keeps the current version, the mock shortens without a "new version" mark; `media.test.ts`: posters saved before keep their own colours). Lint, typecheck, build clean.
- pgTAP `redesign.test.sql` 16/16 live (rolled back): Brand Kit columns and checks, `posting_slots` RLS per operation, other owners refused, 21-slot limit, logo must be the owner's own picture. Security and performance advisors: no new findings (covering FK indexes added).
- E2E on the local production build with mock providers: `experience.spec.ts` 7/7 and `content.spec.ts` 7/7 after the last two fixes (composer → Your drafts with the new draft and its chat open; "Make it shorter" changes the text and uses 1 AI post, Undo brings it back and is saved; a typed change with Enter; voice typing with a faked recognizer in `mr-IN` adds to the typed words; poster footer drawn in the Brand Kit colour `#1e3a8a`, the template's own orange when turned off, `metadata.brand` saved and re-opened), `content.spec.ts` (bottom tabs, Home, publish sheet, Brand Kit save and logo upload, Posts tabs, week calendar and posting times); full suite without billing and publishing 55 passed, 7 skipped (Premium/admin-only); billing pricing page and Free-plan limits 2/2 (the paid flow needs the temporary Vault test secret, not run; no billing change); Premium publishing `publishing.spec.ts` 10/10 with a temporary Premium subscription for the test shop (removed with it; checked afterwards). The WhatsApp connect step now waits up to 15 s for the account to appear: the signup is checked and saved on the server and the page refreshes, which took about 6 s against the hosted database (seen in a debug run), just over the 5 s default.

### Password-reset email (reported 2026-12-06)
- The owner tapped **Forgot password**, saw "Check your email", but no mail came. Supabase's auth log shows the request was accepted and the mail handed to Supabase's **built-in test sender** (`user_recovery_requested`, status 200): production has no custom SMTP yet, and that sender sends at most 2 emails an hour, only to the project team's addresses, from a shared address Gmail often files as Spam. The fix is custom SMTP through Resend (the domain already has Resend's DNS records); steps in [DEPLOYMENT.md](DEPLOYMENT.md#supabase-setup-new-environment), step 5 — an owner action, the API key is entered only in Resend/Supabase.
- In the app (`components/forms/password-reset-forms.tsx`): the "Check your email" screen now says the mail can take a few minutes and to look in Spam and Promotions, and offers **Send the link again** after 60 s (Supabase allows one request per email per minute; too many tries show the rate-limit message). The answer stays the same whether or not the email has an account.

## Logo and app icon (owner's request, 2026-12-04)

The owner sent two images: the horizontal logo (green rounded tile with an orange-awning shop, smile and spark; "Dukaan" green, "Sathi" orange) and a square app icon (the same tile with "DukaanSathi" inside). Originals: `docs/brand/source-logo-horizontal.png`, `docs/brand/source-app-icon.png`.

**Where it shows**
- Every page header (`Logo`, `components/layout/logo.tsx`): the wordmark at 40 px high, `alt` "Dukaan Sathi". Dark mode swaps in a copy with light "Dukaan" letters through `<picture>` + `getImageProps`, so only one file is downloaded. Files: `public/brand/logo-wordmark.png`, `logo-wordmark-dark.png` (white background removed).
- Browser tab: `app/icon.png` (the tile only, 192 px, transparent corners) and `app/favicon.ico` (16/32/48). The old `app/icon.svg` is gone.
- Phone home screen: `app/apple-icon.png` (180 px) and `app/manifest.ts` (name, start `/dashboard`, icons `public/brand/app-icon-192.png` / `-512.png` from the square icon, full-bleed green so phones apply their own rounded mask). `display: 'browser'` so Facebook/Google sign-in and Razorpay checkout keep working as in the browser. (Changed to `standalone` on 2026-12-05 so Chrome can install the app; see "Installable app and premium colours".)
- Link previews (WhatsApp, Facebook): `app/opengraph-image.png` (1200×630, the logo on the page background).
- Meta/Google app icon: `docs/brand/app-icon-1024.png`, `-512`, `-120` replaced with the new icon (`docs/META_APP_REVIEW.md`).

The site colours (teal buttons) are unchanged.

**Tests.** E2E `hardening.spec.ts`: icon, favicon, apple icon, link-preview image and manifest answer 200, the manifest lists both icons, `og:image` is set and the header logo image is visible (7/7). Unit 320, lint, typecheck, build. Phone screenshots checked in light and dark mode (home, login, pricing).

## Policy pages for Razorpay live mode (2026-12-03)

Razorpay gives live API keys only after it verifies the website ("Business website details": Generate Key stays off until then). Its checklist asks for About us, Contact us, Pricing, Terms, Privacy, Cancellation & Refund, and Shipping & Delivery pages. The site had Pricing, Terms and Privacy only.

**New public pages** (English, the legal version, like Terms and Privacy; signed-out access, in the sitemap):
- `/about`: what Dukaan Sathi does and for whom, the languages (from `lib/config/languages.ts`), plans, who runs it.
- `/contact`: service name, operator, email, phone/WhatsApp, address (`ContactDetails`), and what to send for a payment question (account email + Razorpay `pay_` ID).
- `/refund-policy`: cancel any time in Billing (no fee; stops the next renewal; the paid month stays active). A started month is not refunded. A full refund is given for a double charge, a charge after cancelling, or a plan that did not start, if the owner writes within 30 days. Refunds go back to the same method through Razorpay in 5–7 working days. Price changes apply from the next renewal (matches the Terms).
- `/shipping-policy`: online service, nothing shipped. The plan starts when Razorpay confirms the payment. If it is not active in 24 hours, write to us (full refund if it cannot be started).

**Footer.** All seven pages are linked on every public page (`LEGAL_LINKS` in `lib/config/site.ts`, `nav` "Policies"). The Terms link to the refund policy and the Contact page (Terms date: 3 December 2026; Privacy unchanged).

**Operator details** come from server settings, not the code: `BUSINESS_LEGAL_NAME`, `SUPPORT_PHONE`, `BUSINESS_ADDRESS` (not secret, like `SUPPORT_EMAIL`; empty ones are hidden; a name equal to "Dukaan Sathi" is not repeated; pages are static, so redeploy after changing). Razorpay checks the Contact page for them. Set on 2026-12-03 from the owner's details (operator: the proprietor, as in the Razorpay KYC).

**Owner action.** In Razorpay: Account & Settings → Business website details → Add website/app.
- Website `https://dukaansathi.co.in` and the seven page links.
- "Login needed to pay?" Yes, with a separate test account (never the real shop's), entered only in Razorpay's form.
- A sample invoice: for example, a test-mode subscription invoice from Razorpay, as PDF.
- Razorpay says it verifies within about 3 working days. Then Generate Key in Live mode, and use the live plan IDs.

**Tests.** Unit: every policy page is public, in the sitemap and in the footer (317 total). E2E `hardening.spec.ts`: the footer links point to each page and each opens signed out with its heading (7/7). Phone screenshot checked.

## Reel round 2 (owner's request, 2026-12-03)

The owner tested reels on the phone and asked for four changes.

**1. "AI is not set up" on Make AI video.** The production log showed `not_configured` from the Veo model lookup: the Gemini key's model list had no Veo Lite/Fast model. Veo is offered only on the **Gemini API paid tier**, so the likely cause is that the key's Google project has no billing. Now, when no model is listed, the app tries `veo-3.1-lite-generate-preview` anyway and logs Google's own reason (model names and Google's message only, never the key). No credit is used when starting fails. **Owner action:** turn on billing (paid tier) for the key's project in Google AI Studio, then try once more.

**2. Scene time follows the text.** Scenes were 4–6 s even for short texts. New rule (`sceneSecondsFor`, `lib/media/storyboard.ts`): about 15 letters a second plus 0.6 s to look, from 1 to 8 s, and 2 s for a scene without text. Letters are counted as whole Marathi/Hindi letters. Examples: "Hi" → 1 s, "आजच भेट द्या!" → 2 s, the owner's 31-letter hook → 3 s (was 4), a 46-letter line → 4 s (was 6). This applies:
- in new storyboards;
- while typing a scene's text, until the owner sets the time with − / + ("Follows the text length." / "Set by you."). The reel never drops below its 8-second minimum because of this;
- with **Fit times to text**, which applies it to every scene of an existing storyboard (then Save).

When the voiceover is longer than the scenes, the reel now stretches **every scene alike** (`buildTimeline`). Before, it held the last scene. The voice stays roughly with its text and is never cut. The preview does the same once the voiceover file is loaded.

**3. One AI video for the whole reel** (replaced on 2026-12-05 by *AI video in parts*, above). Per-scene clips were too short to be useful. The storyboard page now has one **AI video for the whole reel** card below the scenes (Premium, `ReelAiVideoPanel`): **Make AI video for this reel (8 s)** → confirm → made from the saved scenes.
- **Prompt** (`buildReelClipPrompt`): the shop category and place, the product or title, and up to 4 scene "what to show" directions in order (`reelClipShots`: no repeats, no default opening-text or name-board directions, which ask for writing). Visuals only, same negative prompt as before.
- **Where it shows:** behind every scene that has no picture of its own, instead of the shop photos (`sceneBackgrounds(…, reelClipId)`). It runs through the whole reel and loops if the reel is longer than 8 s (`clipTime`). This applies in the preview, the reel MP4 and Autopilot reels. Scenes with the owner's own picture keep it. The storyboard data is unchanged: the clip is the reel's newest READY `scope = 'reel'` clip (`currentReelClip`).
- **One at a time:** a second tap while one is being made shows that one, with no second charge.
- **Remove AI video** deletes the clip (the scenes go back to the shop photos); the credit is not given back.
- **Make a new AI video** uses one more credit.
- Older per-scene clips still render where they were assigned.
- **Other plans:** one "AI video for reels: Premium plan" note.

**4. Scenes fold up.** Scenes show as short rows: number, type, time, a picture mark and the first two lines of the text. Tap a row to edit it; **Open all / Close all** at the top. They start folded and fold again after **Save** or **Rebuild**; a new scene opens by itself. The page is now about one screen of scenes instead of several.

**Tests.**
- Unit: `sceneSecondsFor` cases, voice stretching, the reel clip in `sceneBackgrounds` and `clipTime`, the whole-reel prompt and `reelClipShots`, the input schema (only the reel id; 316 total).
- E2E `ai-video.spec.ts` (Premium, mock): a refused video is not charged; after a scene fix, one video is made → 11 of 12 → it shows in the preview → it is stored as `scope = 'reel'` with the storyboard unchanged → the reel MP4 is made with it → Remove → shop photos again; the publish page offers only the reel video. Free plan sees the note. 2/2.
- E2E `media.spec.ts`: rows start folded, Open all, typed text sets 2 s, − / + is "Set by you.", fold after save. `reel-video.spec.ts` re-run: 10 passed.

## Owner UX round (owner's request, 2026-12-03)

The owner checked the app on the phone and asked for four changes.

**1. AI video was hard to find.** The **Make AI video (8 s)** panel used to sit inside the closed "Add a picture to this scene" section. It is now on every scene card of a saved, editable storyboard (Premium). Other plans see one "AI video for scenes: Premium plan · See plans" note at the top of the scene list (`AiVideoPremiumNote`), instead of nothing.

**2. One way to start on the dashboard.** The "Write in your words" composer and the "Quick actions" cards did the same job. Owner's choice: keep the composer, remove the quick actions (`QuickActionCard` and `QUICK_ACTION_TYPES` deleted; the type cards on **Create** remain).

**3. Calendar: tap a day → see its posts → schedule a post on it.**
- Tapping a day jumps to that day's panel (`#day`), which lists its planned content and channel posts.
- From today on, the panel has **Schedule a post on this day**: the owner's ready posts (status in `PUBLISHABLE_STATUSES`, newest 20, `getPublishableContent`) with type and status. It opens by itself when the day is empty. Drafts are not listed; the hint says to mark them ready first. With nothing ready it links to the dashboard to make one.
- Choosing a post opens its publish page with `?date=YYYY-MM-DD`: "Schedule" is preselected and the time is that day at 10:00 IST (`defaultScheduleOn`; today → the next quarter hour at least 30 minutes away, never before 10:00; past or invalid dates are ignored). The owner chooses the accounts and the time and confirms. The usual server checks apply (plan, accounts, future time, duplicates). After scheduling, the owner is taken back to that calendar day, where the post now shows.
- The note under the calendar now explains this (`calendar.notice`). The content page keeps the "Plan a date" note (`publishing.notice`).

**4. Reel video looks like a video.**
- One drawing function for the preview and the MP4 (`lib/media/reel-frame.ts` → `drawReelFrame`), so the preview matches the posted video. The preview is now a canvas.
- Text sits in the middle of the frame (not at the bottom), larger (up to 80 px on 720×1280, up to 6 lines), each line on a brand-coloured strip, **typed letter by letter** with a blinking cursor (`typedCount`: 16 letters a second, done by 55% of the scene; Marathi/Hindi letters are counted as whole grapheme clusters with `Intl.Segmenter`, so a letter is never split). Lines keep their final place while typing, so nothing jumps. A paused preview shows the full text.
- Top: progress bars and the shop name on a pill.
- **Shop photos as backgrounds**: a scene without its own picture shows the shop's own uploaded photos (newest 8 READY uploads, `SHOP_PHOTOS_IN_REELS`), in turn (`sceneBackgrounds`), with a slow zoom and drift. No photos → a moving brand gradient. The storyboard summary says how many shop photos are used, or links to **Media** to upload some. Also in Autopilot reels.
- **Google Business Profile photos: Coming soon.** Reading photos from the shop's Google profile needs Business Profile API access, which Google has not approved yet. Until then the owner uploads shop photos in Media.

**Tests.** Unit `owner-ux.test.ts` (6): grapheme splitting, typing pace, per-line typing, background rotation, `defaultScheduleOn` cases, new texts in mr/hi. E2E: `publishing.spec.ts` new calendar test (past day offers nothing; tomorrow → ready list without drafts → publish page preset to that day 10:00 → 11:30 → scheduled → back on the day, job time checked → cancelled), Premium run 9/9; `ai-video.spec.ts` 2/2 (button on the scene card; Free sees the note); `content.spec.ts` (composer present, no quick actions). Content, reel video, experience and media suites re-run (21 passed), Autopilot on Premium 3/3.

## Premium AI video clips (owner's decision, 2026-12-03)

**Decision.** Storyboard reel limits stay as they are (Free 5, Starter 30, Growth 100, Premium 200 a month). Premium also gets **12 AI video clips a month** (Google Veo Lite: 8 s, 9:16, 720p, about ₹35 a clip, so at most about ₹420 a month per Premium shop). Other plans: 0.

**What the owner sees.** Reel storyboard → each scene card shows **Make AI video (8 s)** (since the owner UX round below; before, it was inside "Add a picture to this scene") with "N of 12 AI videos left this month" → confirm ("uses 1 AI video") → "Making AI video… usually 1–3 minutes" → "AI video is ready and added to the scene. Save the storyboard." The clip becomes the scene's moving background in the preview, in the reel MP4 and in Autopilot reels; the owner's text and voice go on top. The scene must be saved first (the prompt is built from the saved scene). Other plans see "AI video for scenes: Premium plan. See plans". Clips are never offered as posts on their own.

**How it works**
- Provider (`services/video/`): `VideoClipProvider { start, check }`. Veo via `@google/genai` (`generateVideos` → `operations.getVideosOperation`); the model is found at runtime (Lite, then Fast) unless `VIDEO_MODEL` is set; the finished file is downloaded on the server with the same `GEMINI_API_KEY` (never logged). `VIDEO_PROVIDER=mock` for tests (refused in production).
- Prompts only in `services/video/prompts.ts`: `buildClipPrompt()` from the shop category, area and the saved scene's "what to show"; visuals only, with a negative prompt against text, prices, logos and watermarks.
- Service (`lib/services/ai-video.ts`): `startAiClip` reserves one `ai_video` credit, starts the job and stores a GENERATING `VIDEO` asset (`metadata.kind = 'ai_clip'`, operation, usage id, scene id). `checkAiClip` (the page asks every 8 s): failed or blocked → FAILED + credit released; older than 10 minutes → FAILED + released; done → file checked by content (`checkClipVideo`: MP4, H.264, portrait, 2–20 s), uploaded to `<owner_id>/videos/<content_id>/clips/<uuid>.mp4`, READY, credit committed. One tap = one clip; no automatic retries. Burst limit `ai_video` 5 per 30 minutes (10 since 2026-12-05, see "Video model: Gemini Omni Flash").
- The storyboard keeps the clip as the scene's `asset_id`; `ownedSceneAssetIds` accepts the owner's READY pictures and AI clips. The reel renderer draws video scenes frame by frame (muted; the reel's voiceover is the only sound). `getReelVideo` only returns `kind = 'reel_video'`, so making the reel MP4 never deletes clips.
- Migration `20261203052330_ai_video.sql`: feature key `ai_video` in the entitlement/ledger checks and `billing_reserve_for`; entitlements Free/Starter/Growth 0, Premium 12.

**Tests.** Unit `ai-video.test.ts` (5): prompt (visuals only, quoted owner text, negative prompt), the test clip passes the clip checker, non-clips are refused, provider config (Veo only with the key, mock never in production), metering + rate limit + id-only input schema + texts in mr/hi. pgTAP `ai_video.test.sql` 9/9 on the live database (rolled back): limits per plan, reserve/commit/release, 13th clip refused, Free refused; `premium_plan.test.sql` updated (voiceover and AI video limits). E2E `ai-video.spec.ts` (Premium temporary subscription, mock provider): clip made → 11 of 12 left → refused scene fails without a charge → saved as the scene background in `clips/` → reel MP4 made with it, clip kept → publish page offers only the reel video; Free plan sees the Premium note; another owner cannot read clips.

**Also fixed.** The `upgrade-insecure-requests` CSP directive (added with the launch-readiness changes) is now sent only on Vercel: on a local http server it sent the browser to `https://localhost` and broke local runs and end-to-end tests.

## Reel video (MP4) and Reels / Shorts publishing (owner's request, 2026-11-29)

**What the owner sees.** Reel storyboard page → card **Reel video (MP4)** → **Make video**. A progress bar shows "Making the video… N%", then "Saving…", "Checking…"; the video plays on the page, downloads as MP4, and **Publish as Reel / Short** opens the publish page with the video chosen. The video is made from the SAVED storyboard (a note under the preview says so) and includes the saved voiceover when there is one. Making it again replaces the old video. The publish page offers "Picture or reel video"; Instagram and Facebook post the video as a Reel, YouTube as a Short (YouTube is now selectable; it needs the video).

**How it works**
- Rendering (browser, `lib/media/reel-render.ts`, timing in `lib/media/reel-timeline.ts`): 720×1280 canvas at 30 fps — scene picture (cover + slow 8 % zoom) or the brand gradient, dark gradient, progress bars, on-screen text (Mukta, shaped by the browser; size fitted to ≤ 6 lines), shop name; 0.4 s cross-fade into the next scene unless it is a "cut". H.264 (`VideoEncoder`, High → Main → Baseline) and the voiceover decoded and resampled to 48 kHz mono, encoded as AAC (`AudioEncoder`), or Opus where the browser has no AAC encoder; muxed with `mp4-muxer` (fast start). When the voice is longer than the scenes, the last scene is held (up to 60 s). Unsupported browsers see "open in Chrome on your phone".
- Saving (`lib/services/reel-video.ts`): `startReelVideoUploadAction` → signed upload URL for a new `<owner_id>/videos/<content_id>/<uuid>.mp4` (storage RLS: MP4 only in `videos/` or `publishing/`); the browser PUTs the file; `saveReelVideoAction` checks the path pattern, size (≤ 50 MB) and the first 1 MB by content (`lib/media/video-file.ts`: ftyp, moov/mvhd duration, video track `avc1` with 9:16 ≤ 1080×1920, sound `mp4a`/`Opus`/none, 8–60 s), stores a READY `VIDEO` media asset (metadata: duration, codecs) and deletes older videos and leftover files of that reel. Deleting the reel deletes its videos. Burst limit: `media_export`.
- Publishing: the job gets its own server-side copy of the MP4 in `publishing/` plus a signed URL (`preparePublishingVideo`), payload `media_kind: 'video'`.
  - Instagram: container `media_type=REELS`, `video_url`, `share_to_feed`; status polled ~50 s; still processing → retried by the scheduler with the same container (never a second container); Opus sound refused before sending ("make the video again in Chrome on your phone").
  - Facebook: `/{page}/video_reels` start → `rupload.facebook.com` with `file_url` → finish `video_state=PUBLISHED`; the video id is the retry reference (an earlier complete upload/publish is reused).
  - YouTube: resumable `videos.insert` (title = first caption line ≤ 100 chars, description = caption, category 22, public, not made for kids); a retry first checks the earlier video id. **Note:** videos uploaded through an unverified Google app are kept private until the app passes Google's API audit; the publish page says so. Quota: each upload costs 1600 of the project's 10 000 daily units (~6 uploads/day until a quota increase).
- Migration `20261129041351_reel_video.sql`: asset type `VIDEO`, `video/mp4`, file size ≤ 50 MB for videos (pictures still ≤ 3.5 MB), `media_assets_video_file` (videos are MP4 in `videos/`, pictures never MP4), bucket 50 MB + `video/mp4`, insert policy rewritten. `20261129041415_reel_video_fix_delete.sql` (recorded fix): the first version also required `content_item_id`, which would have blocked deleting a reel.

**Tests.** Unit `reel-video.test.ts` (10): timeline (voice holds the last scene, 60 s cap, fades, cut), text wrapping/fitting, MP4 checker on synthetic files (AAC/Opus/silent accepted; HTML, missing index, HEVC, AC-3, landscape, 4K, too short/long refused), input schema, publishing rules (Reels on Instagram/Facebook, YouTube needs the video, Google/WhatsApp refuse videos, Instagram refuses Opus), YouTube title, texts in mr/hi. pgTAP `reel_video.test.sql` 11/11 on the live database (rolled back). E2E `reel-video.spec.ts` (real H.264 rendering in Chromium, mock voice/publishing): make → 12 s 720×1280 video saved → voiceover → make again (old file removed, Opus sound + Instagram warning) → listed in media; other owner cannot read or upload; Free plan Facebook Reel published; Premium (temporary subscription): Facebook Reel + YouTube Short in one post, Instagram blocked for Opus sound. Existing specs updated (YouTube selectable, storyboard note).

## Stage 3a — Direct poster (AI designs the whole poster)

**What the owner sees.** On the poster page, under the template preview: "Or let AI design the whole poster". It uses the same lines (headline, message, badge, call to action, shop name, place/phone), size and style the owner already chose. **Design with AI** makes one poster in about 30 seconds; the owner must tick "I checked the spelling, the price and the offer" before **Use this poster**. "Make another version" uses one more credit. A poster that was not confirmed shows the same check on its media page.

**Model test before building** (8 posters, 4 shops, Marathi and Hindi): GPT Image 2.6 Sunburst and Flare both wrote every line, price and offer exactly; Sunburst chosen (~$0.04 vs $0.07–0.16 per poster). One real poster made through the app afterwards was also exact (29 s, 4:5).

**How it works**
- `generateDirectPosterAction` (`app/dashboard/media/actions.ts`): own business resolved on the server → validation (`directPosterSchema`) → plan limit `direct_poster` + burst limit (6 per 10 min) → `startGeneration` (POSTER, one at a time per owner) → `generateDirectPoster()` → `finishGeneration` → commit; any failure releases the credit and marks the asset FAILED.
- Prompt: `buildDirectPosterPrompt()` (`services/media/prompts.ts`) lists the owner's non-empty lines, quoted as data, and tells the model to write exactly those and nothing else (no translation, no added numbers, logos or claims). Ordinary AI pictures keep the "no text in the image" rule.
- Provider: `OpenAIImageProvider` (`services/media/providers/openai.ts`, plain HTTPS, no SDK, one call, 110 s timeout, safe error codes; the key is never logged). Selected by `getDirectPosterConfig()`; `mock` for tests, refused in production.
- Size: the model draws at 1024×1024 / 1024×1536 / 1536×1024; `padToAspect()` (`lib/media/fit-aspect.ts`) fits the whole poster inside 1080×1080, 1080×1350, 1080×1920 or 1920×1080 on a blurred copy of itself — never cropped, so no text is cut — and saves JPEG.
- Safety: stored with `metadata.reviewed = false`; `needsReview()` keeps it out of the publish picker and `createPublication` refuses it on the server until `confirmDirectPosterAction` sets `reviewed = true`.

**Billing.** Migration `20261121145815_direct_poster.sql`: feature `direct_poster` (check constraints, `billing_reserve_for`), entitlements Free 3 / Starter 30 / Growth 70 (owner's decision). Full Growth use ≈ ₹250/month at current prices.

**Tests.** Unit (`tests/unit/direct-poster.test.ts`, 8): owner lines verbatim in the prompt, visuals-only rule kept for pictures, input validation, OpenAI request/key/error mapping, provider selection (mock refused in production), padding to each size, publishing hold. pgTAP (`direct_poster.test.sql`, 9/9 on the live database, rolled back): limits per plan, reserve/commit/release, limit refused, isolation. E2E (`tests/e2e/direct-poster.spec.ts`, mock provider): make → must tick → use; unconfirmed poster asks for the check on its media page. Real OpenAI run through the app: exact Marathi text.

## Premium plan (owner's request, 2026-11-21)

₹999/month, listed after Growth (migration `20261121160050_premium_plan.sql`). Limits chosen for value against AI cost: features that cost almost nothing per use are generous; the two that cost real money (~₹3.5 each) are capped so even a month of full use stays within the price.

| Feature | Free | Starter ₹199 | Growth ₹499 | **Premium ₹999** |
|---|---|---|---|---|
| AI texts | 30 | 200 | 600 | **1500** |
| AI-designed posters | 3 | 30 | 70 | **120** |
| AI pictures | 3 | 20 | 60 | **80** |
| Saved posters | 10 | 100 | 300 | **1000** |
| Reel storyboards | 5 | 30 | 100 | **200** |
| Posts / WhatsApp sends | 10 | 60 | 200 | **600** |

Payment: Razorpay (test mode) monthly plan of ₹999 created and set as `RAZORPAY_PLAN_PREMIUM` in Vercel (production + preview) on 2026-11-22; the amount is always re-checked against the database at checkout. Verified end to end on production (test mode): Mastercard test card → Razorpay subscription → signed webhook → Premium ACTIVE with one captured payment. Production cleanup after testing: temporary e2e admin and mock webhook secret removed. Tests: unit (plan order, Razorpay mapping), config-sync (every plan seeded with every feature), pgTAP `premium_plan.test.sql`, pricing e2e.
