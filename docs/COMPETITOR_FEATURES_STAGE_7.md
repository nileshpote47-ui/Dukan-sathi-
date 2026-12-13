# Competitor features — stage 7: renewal reminders by email and phone notification (2026-12-13)

Owner's request (2026-12-13): "yes email ani whatsapp kinva in app reminder de". Their answers:
- **Channels:** "Email + फोन notification (शिफारस)": email (Resend, from the app's own domain) and phone
  notifications (standard Web Push). **WhatsApp later**: DukaanSathi has no approved WhatsApp number or message
  template yet; the in-app reminders (Home cards, bell) were already there and stay.
- **Which reminders:** the website's paid year ending, the free Starter month ending, and the 7-day free trial ending
  (the trial is new, also in the app).
- **Days:** "App सारखेच दिवस": website 30, 15, 7, 1 days before and on the last day; free month 7, 3, 1 days
  before; trial 2 days before and on the last day (`TRIAL_REMINDER_DAYS`, new).
- **Turning off:** "हो, Settings मध्ये (शिफारस)": emails are on by default; a Settings tick and a "stop" link in every
  email turn them off; phone notifications are turned on per phone; in-app reminders always stay.
- Defaults I chose (told to the owner): the message is in the owner's app language; emails come from
  `no-reply@dukaansathi.co.in` (replies go to `SUPPORT_EMAIL`); an account with only a mobile number gets in-app
  reminders and phone notifications only.

Marathi words, **approved by the owner on 2026-12-13** ("Stage 7 live कर"):
[COMPETITOR_FEATURES_STAGE_7_MARATHI.md](COMPETITOR_FEATURES_STAGE_7_MARATHI.md) (42 new, 1 changed).

## 1. What is sent, and when
- **Same rule as the app:** `websiteReminder()`, `freeMonthReminder()` and the new `trialReminder()`
  (`lib/billing/products.ts`) decide from saved dates only. `dueReminders()` / `plannedDeliveries()`
  (`lib/reminders/plan.ts`, pure) turn them into one email and one notification per reminder day.
- **Same words as the app:** title, line and button come from the approved `reminder.website.*`,
  `reminder.freeMonth.*` and `reminder.trial.*` words (`reminderText()`, `lib/reminders/messages.ts`); prices from the
  database (`billing_products` website-yearly, `billing_plans` starter), formatted in the owner's language. The email
  adds one line with the shop's name and the end date (`remind.email.*`).
- **Who:** the website reminder only for a public website on the Automatic path; the free month and the trial only
  while they are the current plan and no paid plan is waiting to start (`reminders_due()`). Email only to a confirmed
  address of an owner who did not turn emails off; notifications only to phones the owner turned on.
- **Once:** a row in `reminder_deliveries` is claimed before sending (`reminders_begin()`, unique per shop, kind, end
  date, day and channel), so a reminder never goes twice, also not after a failure (no automatic retries). A renewal
  moves the end date, so the next year's reminders start again.
- **When:** a daily job, `reminders-daily` at 04:17 UTC (09:47 India time), calls `POST /api/reminders/run` with the
  server secret, only when some shop has a reminder window open (`reminders_cron_tick()`). The run stops after 50 s;
  a day missed is not caught up later.
- **Test addresses** (`.test`, `.local`, `example.*`) never get a real email (`isTestRecipient()`).

## 2. Email (Resend)
- Only through `services/email/` (`getEmailProvider()`, `sendEmail()`): Resend's HTTPS API with
  `RESEND_API_KEY` (server-only, never logged), sender `EMAIL_FROM` or `Dukaan Sathi <no-reply@dukaansathi.co.in>`
  (the domain is already verified in Resend for the sign-in emails), an idempotency key per reminder, and
  `List-Unsubscribe` + `List-Unsubscribe-Post` (one-click unsubscribe in mail apps). **Without the key nothing is
  emailed** (the reminders still show in the app and phone notifications still work).
- The email (`reminderEmail()`, `lib/reminders/email.ts`): subject "{title} · {shop}", plain HTML with inline styles
  and a text copy, one button into the app, every value escaped.
- **Stop link:** `/reminders/stop?t=<token>&lang=<language>` (public, noindex). The token is the owner's id with an
  HMAC from a key derived from the server secret (`stopToken()` / `readStopToken()`, `lib/reminders/stop-token.ts`);
  the page asks once ("आठवणीचे ईमेल बंद करायचे?"), then `reminders_email_off()` sets
  `profiles.reminder_emails = false`. Mail apps' one-click unsubscribe posts to `/api/reminders/unsubscribe`. A wrong
  link says so and points to Settings.

## 3. Phone notifications (Web Push)
- Only through `services/push/` (`getPushProvider()`, the `web-push` library). The push keys (VAPID) are derived from
  `PUBLISHING_SERVER_SECRET` (`vapidKeys()`), so no new secret; the public half is passed to the page.
- **Settings → "फोनवर सूचना"** (`PushReminders`): "या फोनवर सुरू करा" registers `/sw.js` and asks the browser;
  the phone is saved by `savePushSubscriptionAction` (Zod `pushSubscriptionSchema`, `push_save` rate limit,
  `push_save_subscription()`: owner from `auth.uid()`, at most 10 phones per owner, a phone moves to the account that
  turned it on last). "चाचणी सूचना पाठवा" (`push_test` rate limit) and "बंद करा". Blocked, unsupported and iPhone
  "add to Home Screen first" states are explained in words.
- **Only known push services** (`fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com`,
  `*.notify.windows.com`): the same list in the database check and `PUSH_ENDPOINT`
  (`lib/reminders/push-endpoint.ts`), so the server can never be made to call another host. A phone the push
  service reports gone (404/410/403) is removed.
- `public/sw.js` shows the notification and opens only an app path when tapped; it is served with `no-cache` and its
  own strict CSP (`next.config.ts`).

## 4. In the app
- **Trial reminder (new):** a card on Home and in the bell 2 days before and on the last day of a trial ("मोफत ट्रायल:
  2 दिवस बाकी" / "आज संपेल"; nothing is charged; button "प्लॅन पाहा" → plans). While it shows, the green trial banner
  on Home hides so it is not said twice.
- **Settings:** a new tick "वेबसाइटचं वर्ष, मोफत महिना किंवा मोफत ट्रायल संपण्याआधी मला ईमेल करा" (on by default),
  saved with the other preferences; accounts without an email see that reminders come in the app and as phone
  notifications. The "product updates" hint now says no news emails have been sent yet.
- **Privacy:** summary line `legal.privacy.s6`; "What we collect" (reminder choices, notification phones), "How we use
  it", and Resend and the browser's push service in the list of processors. `legalUpdated` → 2026-12-13.

## 5. Database
Migration `20261213130550_reminders.sql` (**applied to production 2026-12-13** with the owner's yes; types match the real
columns; advisors: only the known kinds — a server-only table without policies, secret-gated functions callable by
anon/authenticated like publishing and autopilot):
- `profiles.reminder_emails` (default true; owners may change it, column grants).
- `push_subscriptions` (RLS: owners read and remove their own; saved only through `push_save_subscription()`).
- `reminder_deliveries` (no policies; server functions only; rows older than 400 days removed by the daily job).
- Secret-gated functions (`publishing_assert_server`): `reminders_due`, `reminders_begin`, `reminders_finish`,
  `reminders_push_result`, `reminders_email_off`; `reminders_cron_tick()` + the `reminders-daily` job.
- pgTAP `supabase/tests/database/reminders.test.sql` (36).

## Checks (2026-12-13, local server, mock providers, production database, test users only)
- lint pass; typecheck pass; unit 38 files, 649/649 (new `tests/unit/competitor-stage-7.test.ts`, 25: trial days,
  due and planned reminders, push address list = database check, email escaping and links, stop-link forgery,
  test addresses, Resend request and headers, push keys, the runner with a fake database); build pass.
- pgTAP on production inside a transaction that was rolled back: 36/36. Afterwards: no new tables, column or job left,
  no test users or shops.
- Phone check 360 px (mr, hi, en): the stop page (ask, done, wrong link) and Settings (email tick, phone
  notifications); no sideways scrolling; screenshots looked at.
- After the migration (2026-12-13): pgTAP on production again, rolled back: 36/36, nothing left. e2e
  `competitor-stage-7.spec.ts` on a local test server (mock senders, test clock) 4/4 on Pro and with Lite on; stage 1,
  content and analytics e2e (Settings, trial) pass on Pro (the trial check is skipped with Lite on, as before). Two
  fixes found by the e2e: the test expected the second run to count the shop (it counts only shops with something left
  to send); and the stop page now checks the link when it opens (`isStopLink()`, signature only, changes nothing), so a
  broken link says "this link does not work" at once instead of after the tap (unit 26 in the stage 7 file, 650 in all).
  Test data removed (checked with SQL: no test shops, subscriptions, sent reminders or phones; profiles reset).

## Deployed (2026-12-13, release `f0db7af`)
- Migration `20261213130550_reminders.sql` applied; the `reminders-daily` job is scheduled (`17 4 * * *` UTC = 09:47 India time).
- On https://dukaansathi.co.in (Lite on): `competitor-stage-7.spec.ts` 3 passed + 1 expected skip (the sending run needs
  `E2E_REMINDERS_TEST_CLOCK=1` and a local server, so it never sends from production); stages 1–5 22 passed + 3 expected
  skips (the trial is Pro only; the fixed-date festival journey runs only locally).
- By hand: `POST /api/reminders/run` without the secret → 401; `/api/reminders/unsubscribe` with a broken link → 400;
  `/reminders/stop?t=bad` says "ही लिंक चालत नाही" at once and is `noindex`; `/sw.js` is served with `no-store`.
- No runtime errors since the deploy. Test data removed (checked with SQL: no test shops, subscriptions, customers,
  referral codes, sent reminders or phones; profiles unchanged); no real shop touched.
- Emails stay off until `RESEND_API_KEY` is added (below); phone notifications work now for owners who turn them on.

## Owner's steps
1. ~~Approve the words~~ and ~~say yes to the migration and deploy~~ — done 2026-12-13.
2. Resend API key for emails (Marathi steps in the words doc): Resend → API Keys → Create, permission "Sending
   access", domain `dukaansathi.co.in`; then Vercel → Project → Settings → Environment Variables → `RESEND_API_KEY`,
   Production only, Sensitive; redeploy. Until then only in-app reminders and phone notifications.

## Not done here
- WhatsApp reminders (need DukaanSathi's own approved WhatsApp number and template).
- Next stage, starting with the owner's decisions: nearby-shop comparison (needs a Google Places key).
