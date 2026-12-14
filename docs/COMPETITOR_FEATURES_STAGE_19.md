# Competitor features stage 19 — "Synqora अभ्यास", DukaanSathi's side

**Status: deployed to production 2026-12-14 (release `a3f2e14`); the page shows "लवकरच" until Synqora is live** (owner's choice "Synqora
अभ्यास — DukaanSathi बाजू", picked together with "आठवड्याचा हिशोब (शिफारस)" on 2026-12-14). It follows option A of
[SYNQORA_INTEGRATION_PLAN.md](SYNQORA_INTEGRATION_PLAN.md). Decisions were made on the owner's standing "dont ask me
do on your own" and are listed below; the owner can ask for any of them to change.

## What the owner sees

A new page **"माझ्या व्यवसायाचा अभ्यास"** (`/dashboard/study`, Lite and Pro, every plan), opened from My Dukaan
("व्यवसायाचा अभ्यास", Pro list and Lite list).

1. **Off (production today)**: while `SYNQORA_URL` and `SYNQORA_SHARED_SECRET` are not both set, the page says
   "लवकरच: Synqora सुरू झाल्यावर इथून तुमच्या व्यवसायाचा अभ्यास मागवता येईल." and has no button. Nothing is sent
   anywhere.
2. **Missing details**: Synqora needs the shop's description and pincode. If one is missing, the page says which
   one and links to that profile step (`/profile/description?back=study`, `/profile/address?back=study`); after
   saving, the owner comes back to the study page.
3. **Consent screen**: the page lists **exactly what will be sent** (shop name, description, pincode, district,
   village/taluka, what the shop sells, who the customers are, the study language) and how the shop sells
   (दुकानातून / ऑनलाइन / दोन्ही, one tap). A yellow box says what is **never** sent: phone, email, WhatsApp number,
   UPI ID, the shop's customers and the owner's name. The owner ticks "वरची माहिती अभ्यासासाठी Synqora ला
   पाठवायला माझी परवानगी आहे." and taps **"अभ्यास सुरू करा"**.
4. **Waiting**: "Synqora अभ्यास करत आहे" ("साधारण काही मिनिटं लागतात…") with a button to look again. A request
   Synqora does not answer within 2 hours is given up and not counted.
5. **The study**: shown read-only, in the owner's language as Synqora wrote it. A yellow note says it was made by
   Synqora with AI, may contain mistakes, and whether it came from internet research or is an estimate from
   general knowledge without direct information about the shop's area. Open: the local area, chances (with benefit and effort), what is missing. Folded: competitors, demand,
   what people search for, customer needs, seasons, risks, sources. Sources are links only when they are plain https
   addresses, and open without telling the site where the click came from.
6. **Remove**: "हा अभ्यास काढून टाका" (asks first). The study's content is deleted at once; DukaanSathi also asks
   Synqora to forget it (best effort). The month still counts as used.
7. **Once a month**: one study per shop per India-time calendar month. When it is used, the page says from which
   date the next one can be asked. A failed or lost request is not counted.

## How it works

- On the tap, `startStudyAction` (rate limit `synqora_study`, 5 per 10 minutes; `trySend()` with no net) →
  `startStudy()` (`lib/services/synqora.ts`): it reads the owner's business on the server, builds the intake only
  from saved profile fields (`buildStudyIntake()`, `lib/synqora/intake.ts`), claims the month with
  `synqora_study_begin(p_secret, …)`, then asks Synqora through `getSynqoraProvider()` (`services/synqora/`). If
  Synqora does not accept within 10 seconds, the claim is given back (`synqora_study_release`) and nothing is
  counted. No retries.
- Every request and callback is signed: `X-Synqora-Timestamp` + `X-Synqora-Signature: v1=<HMAC-SHA256 of
  "<timestamp>.<raw body>">` with the shared secret; older than 5 minutes or wrong = refused
  (`lib/synqora/signature.ts`, constant-time compare).
- Synqora answers at `POST /api/synqora/callback` (public route, no session): 404 when off, 413 over 200 000 bytes,
  401 bad or old signature, 400 bad body, 404 unknown request, 409 already answered, 422 study not in the agreed
  shape (the request is marked failed so the owner may ask again), 204 saved. The study is checked and cut by
  `marketStudySchema` (lists at most 15 competitors, 20 sources, 12 others; long text cut; unknown fields dropped)
  before `synqora_study_finish(p_secret, …)` saves it.
- Nothing from the intake, the study or a callback body is ever logged.
- The full contract for the Synqora team: [SYNQORA_STUDY_API.md](SYNQORA_STUDY_API.md).

## Decisions (owner's standing go-ahead)

- **"लवकरच" until Synqora is live**: the page, the link in My Dukaan and the privacy text are live; the button only
  appears when both Synqora settings are set on Vercel.
- **One study per month, no credits**: a market study does not change week to week; the price (if any) is for the
  owner to decide later. The limit is in the database, not only in the app.
- **Only the shop's public business details are sent** (the same kind of facts that are on the shop's website).
  Never the phone, email, WhatsApp, UPI ID, customers, birthdays, owner's name, map location or login details.
- **Consent every time**: the tick is required on the server too (Zod `z.literal(true)`); it is not remembered.
- **Shown as Synqora wrote it** with "Synqora" and "AI" named and a reminder to check before deciding — DukaanSathi
  never adds or changes facts in a study.
- **The owner can remove a study at any time**; DukaanSathi keeps only that a study was asked that month.
- **Language**: the study is asked in the owner's app language (मराठी / हिंदी / English).

## Database

Migration `20261214143034_synqora_studies.sql`: table `synqora_studies` (owners can only read their own rows; nobody
writes them directly), `synqora_study_begin()` (server secret + signed-in owner; month and pending checks under an
advisory lock), `synqora_study_release()` (only the owner's own pending request, within 10 minutes),
`synqora_study_finish()` (server secret; only a pending request), `synqora_study_forget()` (owner's own; READY →
DELETED with the content removed, FAILED → removed). pgTAP `supabase/tests/database/synqora_studies.test.sql`
(30 tests: RLS, no direct writes, the secret, consent values, the month and pending rules, the 2-hour give-up,
release window, finish only once, forget). Security advisor: only the expected warning that the secret-gated
`synqora_study_finish()` can be called by `anon` (the callback route has no signed-in owner); it refuses without
the server secret.

## Settings (Vercel, server-only)

| Name | Meaning |
|---|---|
| `SYNQORA_URL` | Synqora's https address (no path, no query); http only for localhost outside production |
| `SYNQORA_SHARED_SECRET` | at least 32 characters; the same value in Synqora |
| `SYNQORA_PROVIDER` | `mock` for tests only |

## Words

73 new — [COMPETITOR_FEATURES_STAGE_19_MARATHI.md](COMPETITOR_FEATURES_STAGE_19_MARATHI.md).

## Checks (2026-12-14)

- lint, typecheck, unit 810/810 (new `tests/unit/competitor-stage-19.test.ts`, 29 tests: intake only from allowed
  fields and never phone/email/WhatsApp/UPI, missing description or pincode, signatures (good, missing, stale,
  wrong, tampered), month bounds in India time, study states, the study schema cuts lists and drops unknown fields,
  https-only source links, the provider is off without both settings and refuses http outside localhost, the mock,
  every word in three languages, privacy text, public route, rate limits, no dictionaries in the browser, nothing
  logged from the intake or the study), build.
- pgTAP 30/30 on the production database (inside a rolled-back transaction), then the migration applied.
- e2e (new `tests/e2e/competitor-stage-19.spec.ts`): with Synqora off the page says "Coming soon" and the callback
  answers 404; with the test Synqora: the callback refuses unsigned answers and requests DukaanSathi never made; the
  page asks for the missing details, shows exactly what is sent (and never the phone, email or UPI ID), no tick =
  refused, a request Synqora refuses is given back; the study comes back signed, is shown with its AI note, cannot
  be answered twice, can be removed, and the month is then used; another owner sees nothing of it. Pro 4 passed
  (+1 off-state skipped) on a local server with the test Synqora; Lite off-state passed.
- Phone check at 360 px in mr/hi/en (consent, waiting and the study): no sideways scrolling.

## Files

- New: `supabase/migrations/20261214143034_synqora_studies.sql`, `supabase/tests/database/synqora_studies.test.sql`,
  `lib/config/synqora.ts`, `lib/synqora/{intake,signature,month}.ts`, `lib/validation/synqora.ts`,
  `lib/data/synqora.ts`, `lib/services/synqora.ts`, `services/synqora/{types,provider}.ts`,
  `services/synqora/providers/{http,mock}.ts`, `app/api/synqora/callback/route.ts`,
  `app/dashboard/study/{page,actions}.tsx|ts`, `components/study/{study-panels,study-view}.tsx`,
  `docs/SYNQORA_STUDY_API.md`, this doc, the words doc, the tests.
- Changed: `lib/config/site.ts` (`PUBLIC_ROUTES`), `lib/config/rate-limits.ts`, `lib/config/navigation.ts`,
  `components/lite/lite-my-dukaan.tsx`, `lib/profile/journey.ts` (back to the study page), `app/privacy/page.tsx`,
  `types/database.ts`, `lib/i18n/messages/{en,mr,hi}.ts`, `.env.example`, `tests/unit/config-sync.test.ts`,
  `CLAUDE.md`, `tests/e2e/README.md`, `PROJECT_PHASES.md`, `docs/SYNQORA_INTEGRATION_PLAN.md`.

## Production (2026-12-14)

Health `a3f2e14`; `/dashboard/study` signed out goes to the sign-in page; `POST /api/synqora/callback` answers 404
(Synqora not set up); the privacy page names Synqora, what it receives and how to remove a study; stage 19 e2e on
production with Lite on: the "Coming soon" test passed (the other 4 need the local test Synqora; checked locally); no
runtime errors; no test shops and no study rows left (checked with SQL).

## What is left (Synqora's side and the owner)

1. Build in the Synqora repository: `POST /api/study` (accept and work in the background), `POST /api/forget`, and
   the signed callback, as in [SYNQORA_STUDY_API.md](SYNQORA_STUDY_API.md).
2. Deploy Synqora on an https address.
3. Set `SYNQORA_URL` and `SYNQORA_SHARED_SECRET` on Vercel (DukaanSathi) and the same secret in Synqora; redeploy.
   The button then appears by itself.
4. The owner decides whether the study stays free (one a month) or becomes part of a plan.
