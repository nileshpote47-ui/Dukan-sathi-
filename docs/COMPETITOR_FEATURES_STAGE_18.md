# Competitor features stage 18 — last week's summary every Monday

**Status: deployed to production 2026-12-14 (release `1dc2475`)** (owner's choice "आठवड्याचा हिशोब (शिफारस)", picked together with "Synqora अभ्यास
— DukaanSathi बाजू" on 2026-12-14). Decisions were made on the owner's standing "dont ask me do on your own" and are
listed below; the owner can ask for any of them to change.

## What changed

Owners could see each number in a different place (website visitors on My Dukaan, posts on Posts, customers on "माझे
ग्राहक") but nobody told them how the week went. Now:

1. **Every Monday at 09:23 India time** each owner who has phone notifications on gets one notification:
   **"मागच्या आठवड्याचा हिशोब"** with, for example, "वेबसाइट पाहणारे: ७ · नवीन पोस्ट: ३ · नवीन ग्राहक: २". Tapping it
   opens the new page.
2. **A page "मागच्या आठवड्याचा हिशोब"** (`/dashboard/week`, Lite and Pro, every plan) shows the same numbers for last
   week (Monday to Sunday, India time) as big tiles, with "आजची पोस्ट" and "ग्राहक जोडा" buttons. It opens from My
   Dukaan ("आठवड्याचा हिशोब", Pro list and Lite list) and from Settings.
3. **A quiet week is said honestly**: "मागचा आठवडा शांत होता. या आठवड्यात रोज एक पोस्ट टाकूया!" — never invented
   numbers.
4. **Settings → "दर सोमवारी आठवड्याचा हिशोब"**: सुरू / बंद. If no phone has notifications on, the card and the page
   say so and link to the phone notifications card.

## The numbers

Only from `week_summary(p_business_id, p_from, p_to)` (one definition, security invoker, so an owner can only count
their own shop):

| Line | What is counted | Shown |
|---|---|---|
| वेबसाइट पाहणारे | sum of `shop_website_visits` for the India-time days of the week (stage 16: one phone once a day) | only when the shop's website has been public |
| नवीन पोस्ट | `content_items` created that week, except Autopilot drafts the owner has not approved | always |
| टाकलेल्या पोस्ट | posts published through the app that week (`publishing_jobs` PUBLISHED, one per post) | only when there were some (most shops publish through the app only once Facebook approves the app, so a 0 would mislead) |
| नवीन ग्राहक | `whatsapp_contacts` added that week | always |

## How it is sent

- pg_cron `weekly-summary` (`53 3 * * 1` = Monday 09:23 India time) runs `weekly_summary_cron_tick()`: it removes
  weekly-summary delivery rows older than 30 days, and only when some owner with the summary on has a phone, calls
  `POST /api/reminders/weekly-summary` with the server secret (Vault `publishing_runner_url`,
  `publishing_server_secret`), like the daily post reminder.
- The route checks the secret and runs `runWeeklySummaries()`: `weekly_summary_due(p_secret, p_now)` lists the shops
  (summary on, at least one notification phone, the shop existed before the week ended, not yet sent this week);
  each week is claimed first in `reminder_deliveries` (kind `weekly_summary`, period = the week's end; once only),
  then the message goes to each of the owner's phones (`sendClaimedPush()`, shared with the daily post reminder;
  a gone phone is forgotten). No retries; next Monday is another summary.
- Words only from `weeklySummaryMessage()` (`lib/reminders/weekly-summary.ts`) with the approved `week.*` words and
  the owner's language; numbers in that language's digits.

## Decisions (owner's standing go-ahead)

- **On by default** (`profiles.weekly_summary default true`): it reaches only phones where the owner already turned
  notifications on, it is the owner's own numbers, and it is one notification a week. Off is one tap in Settings.
- **Monday 09:23 India time**: the week has ended, the shop is opening; not on the hour (cron traffic), not in the
  late evening.
- **Last week = Monday to Sunday, India time**, the same as the rest of the app's weeks.
- **Phone notification only** — no email (Resend is off in production), no WhatsApp (no approved number).
- **No AI, no credits, no comparison with other shops, no scores** — only counts the owner can check.
- **A shop made during the week gets its first summary the Monday after a full week**.

## Database

Migration `20261214095158_weekly_summary.sql`: `profiles.weekly_summary` (owners can change only this column of the
new ones), `reminder_deliveries` kind `weekly_summary`, `week_summary()` (security invoker), `weekly_summary_due()`
(security definer, server secret), `weekly_summary_cron_tick()` (execute revoked from everyone), the cron job.
pgTAP `supabase/tests/database/weekly_summary.test.sql` (26 tests: the numbers for a prepared week, Autopilot drafts
not counted, website only when public, no phone / summary off / new shop not listed, a quiet shop listed with zeros,
claimed once, the secret, the cron schedule). Security advisor: only the expected warning that the secret-gated
`weekly_summary_due()` can be called (like `daily_post_due()`); it refuses without the server secret.

## Words

22 new and 1 changed — [COMPETITOR_FEATURES_STAGE_18_MARATHI.md](COMPETITOR_FEATURES_STAGE_18_MARATHI.md).

## Checks (2026-12-14)

- lint, typecheck, unit 781/781 (new `tests/unit/competitor-stage-18.test.ts`, 15 tests: last week in India time
  incl. Sunday night and the new year, which lines show, the quiet message, the message in mr/en with Marathi
  digits, every word in three languages, privacy text, migration wiring, Settings schema and rate limit, public but
  secret-checked route, navigation and My Dukaan, no dictionaries in the browser and no push keys in logs, the run:
  claim, gone phone, already claimed, failed, test mode, no secret), build.
- pgTAP 26/26 on the production database (inside a rolled-back transaction), then the migration applied.
- e2e (new `tests/e2e/competitor-stage-18.spec.ts`): the run refuses without the secret; My Dukaan opens the page,
  a new shop's quiet week (zeros, no website line, the honest note), "हवा?" link to Settings, Settings off/on saved;
  the owner's own numbers count a new post and a new customer and another owner sees zeros for this shop; only the
  server may list who is due; with the test clock: no summary for a shop that did not exist last week, one summary
  the next Monday, never twice in a week, none when turned off, none without a named test shop. Pro 4/4 and Lite 4/4
  on a local server, plus the daily post reminder (stage 9, its sender was shared) 3/3 on both.
- Phone check at 360 px in mr/hi/en (the page and the Settings card): no sideways scrolling.

## Files

- New: `supabase/migrations/20261214095158_weekly_summary.sql`, `supabase/tests/database/weekly_summary.test.sql`,
  `lib/config/weekly-summary.ts`, `lib/reminders/weekly-summary.ts`, `lib/reminders/weekly-summary-runner.ts`,
  `lib/reminders/push-send.ts`, `lib/data/week-summary.ts`, `lib/validation/weekly-summary.ts`,
  `app/api/reminders/weekly-summary/route.ts`, `app/dashboard/week/page.tsx`,
  `app/dashboard/settings/weekly-summary-actions.ts`, `app/dashboard/settings/weekly-summary-choice.tsx`, this doc,
  the words doc, the tests.
- Changed: `lib/reminders/daily-post-runner.ts` (uses the shared sender), `lib/reminders/test-clock.ts`,
  `lib/config/site.ts` (`PUBLIC_ROUTES`, legal date), `lib/config/navigation.ts`, `lib/config/rate-limits.ts`,
  `lib/services/business.ts`, `app/dashboard/settings/page.tsx`, `components/lite/lite-my-dukaan.tsx`,
  `app/privacy/page.tsx`, `types/database.ts`, `lib/i18n/messages/{en,mr,hi}.ts`, `CLAUDE.md`,
  `tests/e2e/README.md`.

## Production (2026-12-14)

Health `1dc2475`; `POST /api/reminders/weekly-summary` answers 401 without the server secret and with a wrong one;
`/dashboard/week` signed out goes to the sign-in page; the privacy page says what the Monday notification carries;
stage 18 e2e on production with Lite on: 3 passed, 1 skipped (the sending check needs the local test clock; checked
locally); no runtime errors; test data removed (checked with SQL). The cron job `weekly-summary` is scheduled; the
first real summaries go out on Monday 2026-12-21 at 09:23 India time.
