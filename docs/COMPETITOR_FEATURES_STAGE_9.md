# Competitor features — stage 9: the daily post reminder (2026-12-13)

Owner's choice (2026-12-13), from the "Next" list: "रोजची post आठवण (शिफारस)". The owner's standing instruction
was "dont ask me do on your own", so these decisions were made in the app's existing style and are written down
here for the owner to change at any time:

- **Off until the owner turns it on.** Settings → "रोज पोस्टची आठवण": one tap picks the India-time hour
  (8 am, 10 am, 1 pm, 6 pm or 8 pm) or "बंद". Home (Lite and Pro) shows "रोज पोस्टची आठवण हवी?" under today's
  post until a time is chosen.
- **Phone notifications only**, to the phones where the owner turned notifications on (stage 7's Web Push). No
  email (a daily email would be too much) and no WhatsApp (no approved DukaanSathi number or template yet).
- **At most once a day per shop**, and **not on a day the shop already published** a post.
- **What it says:** what Home shows at that moment. With a ready post (the owner's newest READY post, else a
  recent draft with text, the same rule as Home): "आजची पोस्ट तयार आहे — <title>". Otherwise today's first idea
  from the app's fixed list (festivals first, then everyday ideas for the shop's kind): "आज दुकानासाठी कल्पना —
  <idea>". A tap opens Home. Nothing is invented, no AI, no credits.

Words: [COMPETITOR_FEATURES_STAGE_9_MARATHI.md](COMPETITOR_FEATURES_STAGE_9_MARATHI.md) (18 new, 1 changed).

## How it works

1. **Database** — migration `20261213223421_daily_post_reminder.sql`:
   - `profiles.daily_post_hour smallint` (null = off; database check 6–22; owners may write only this column of
     theirs through the existing profile policies and column grants).
   - `reminder_deliveries.kind` also accepts `daily_post`: the day is claimed with `reminders_begin(…,
     'daily_post', <India-time day start>, 0, 'push')`, so a shop is reminded at most once per India-time day.
   - `daily_post_due(p_secret, p_now)` (security definer, asserts the server secret): shops whose owner chose the
     current India-time hour, have a notification phone, were not reminded today and published nothing today;
     with the ready post title (same rule as Home), the language and the phones.
   - `daily_post_cron_tick()` + pg_cron `daily-post-reminder` at minute 31 UTC (= one minute past each India-time
     hour). It does nothing unless some owner chose that hour and has a phone; otherwise it calls
     `/api/reminders/daily-post` with the server secret (the URL is the publishing runner's, from Vault). Old
     daily claims (over 3 days) are removed. Execute is revoked from everyone; only pg_cron runs it.
2. **Server** — `POST /api/reminders/daily-post` (Bearer server secret, `safeEqual`) → `runDailyPostReminders()`
   (`lib/reminders/daily-post-runner.ts`): for each due shop, claim the day, send to each phone through
   `getPushProvider()`, forget phones the push service says are gone (`reminders_push_result`), then mark the claim
   sent/failed. No retries; a 50 s budget per run. The words come only from `dailyPostMessage()`
   (`lib/reminders/daily-post.ts`, pure, `daily.push.*`).
3. **Settings** — `DailyPostChoice` (`app/dashboard/settings/daily-post-choice.tsx`) → `saveDailyPostHourAction`
   (Zod `dailyPostSchema`: one of `DAILY_POST_HOURS` or null; `daily_post_save` rate limit; `updateProfile()`).
4. **Home** — `DailyPostLink` (`components/home/daily-post-link.tsx`) under today's post, Lite and Pro, only while
   no time is chosen and phone notifications can work on this server.
5. **Privacy** — `legal.privacy.s6` now also mentions the optional daily notification.
6. **Tests** — `REMINDERS_TEST_CLOCK=1` (outside production only) lets the e2e run fix "now" and remind only the
   test shop (`lib/reminders/test-clock.ts`, shared with stage 7's run route).

## Checks (2026-12-13)

- pgTAP `supabase/tests/database/daily_post.test.sql` on production with the migration in the same rolled-back
  transaction: 25/25 (column check, delivery kind, secret check, due rules: hour, phone, already reminded,
  published today, ready title vs idea, old drafts, other owners; cron job; grants), nothing left.
- Unit: `tests/unit/competitor-stage-9.test.ts` (10): words and fallbacks, hours match the database check, schema,
  rate limit, public route with a secret check, runner (claim once, gone phone, failed, test mode, no secret).
- e2e: `tests/e2e/competitor-stage-9.spec.ts` (3) on a local server with `PUSH_PROVIDER=mock` and
  `REMINDERS_TEST_CLOCK=1`: the route refuses callers without the secret; Home link → Settings → choose 6 pm
  (saved, "phone notifications" note, Home link gone) → off (saved); the database refuses hour 3; the run sends at
  8:10 India time, not at 10:10, never twice the same day, and nothing without a test shop.
- Phone check 360 px mr/hi/en: Home link and Settings card, no sideways scrolling, every button at least 44 px.
