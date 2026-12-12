# Competitor features — stage 1 (2026-12-12)

Owner's request (2026-12-12): add the features competitors have, starting with stage 1 of the feature list
(WhatsApp Status, 7-day free trial, Google profile score). Stages 2 and 3 are not started.

## 1. One tap to WhatsApp Status
- "WhatsApp स्टेटसला ठेवा" on a post's page, on the Pro home "today's post" card and (owner's decision 2026-12-12)
  on the Lite home's "आजची पोस्ट" card, under "WhatsApp वर पाठवा".
- Poster/carousel: a 1080 × 1920 status picture is drawn in the owner's browser: the owner's picture whole in the
  middle (never cropped, so text and prices stay readable), a blurred darker copy above and below, space kept for
  WhatsApp's own bars. Reel: its MP4 is shared as it is.
- The phone's share menu opens with the file and the post's WhatsApp text (also copied to the clipboard). The owner
  picks WhatsApp → "My status". WhatsApp has no API for statuses, so the app posts nothing and uses no credit.
- A computer (no file sharing) downloads the status picture instead.

## 2. 7-day free trial of a paid plan
- Plans with a trial are data: `billing_plans.trial_days` (Starter 7, Growth 7, Premium 0 because its AI video
  clips cost money per clip). Change the number to change the offer.
- "7 दिवस मोफत वापरून पाहा" on Billing (and a badge on the plan cards and the public pricing page). One confirm that
  says: no card or UPI, nothing taken, back to Free after 7 days, one trial per shop.
- **Razorpay:** a trial creates no Razorpay subscription, order or mandate. It is a plain `business_subscriptions`
  row with provider `trial`, written only by `billing_start_trial()`. Nothing can be charged. To keep the plan the
  owner buys it through the normal Razorpay checkout (any paid plan can be bought during the trial); the paid plan
  then replaces the trial.
- One trial per shop that never had a trial or a paid/complimentary plan (an abandoned checkout does not count).
- Ends at its exact end (paid plans keep one extra day for the renewal webhook; a trial does not).
- Credits: the trial plan's monthly allowance is given during the trial. When it ends, `billing_settle_trial()`
  leaves what the shop's current plan would leave this month (limit minus this month's use), recorded as an EXPIRY
  row with reference `trial` — so a trial cannot be used to keep Growth credits for the rest of the month. Buying a
  plan after the trial tops up to that plan's full limit as usual.
- Home shows "X दिवस बाकी" during the trial; Billing shows days left and the end date.
- Migration `20261212031302_free_trial.sql`; pgTAP `free_trial.test.sql` (22 tests, passed on the remote database in
  a rolled-back transaction). The code works without the migration (no trial is offered until it is applied).

## 3. Google profile score
- On the Google step of the setup journey, and one line on My Dukaan.
- Score out of 100 from what the shop saved in DukaanSathi: Google Maps link (25), Google review link (15), name and
  type (10), phone (10), full address with PIN code (10), opening hours (10), description of at least 80 letters
  (10), logo or shop photo (10). Each open part has a "भरा" link (the biggest one highlighted).
- Bands: 80+ चांगलं, 50+ अजून सुधारता येईल, else काम बाकी आहे (icon and words, never colour alone).
- Honest: Google's own profile is not read (the Business Profile API is not approved). The card says so, and lists
  four things to check on Google by hand (same phone and hours, 10+ photos, reply to every review, a weekly post),
  which are not scored.

## Together with Lite (2026-12-12)
Stage 1 was built on its own branch while Lite went live. It was merged into the Lite branch and checked with Lite
on and off. Owner's decisions (2026-12-12):
- **Free trial and the free Starter month.** A trial is not a paid plan. When a shop in its 7-day trial finishes
  the Automatic setup ("Pro सुरू करा"), the free Starter month starts at once and the trial ends at that moment
  (`billing_grant_free_month()`, migration `20261212062933_free_month_ends_trial.sql`; returns `ended_trial`). The
  trial's extra credits end with it as usual (`billing_settle_trial()`): the shop keeps what Starter leaves this
  month. Before the owner taps, the finish card says so: "तुमची {plan} ची मोफत ट्रायल इथे संपेल आणि मोफत Starter
  महिना सुरू होईल." The Automatic pay screen no longer says "you are on a paid plan" to a shop in its trial.
  A real paid or complimentary plan still gets no free month.
- **One free offer per shop.** A shop that got the free month cannot start a trial afterwards (it already had a
  plan). A shop that had a trial can still get the free month.
- **WhatsApp Status in Lite:** yes, on the Lite home's today's post (see 1).
- **Trial only in Pro:** the "try free" button is on Billing, which is a Pro screen. Lite shows no trial. The badge
  on the public pricing page is true, and the trial can be started after switching to Pro.
- **Google score on the Google step:** it now sits under the step's own work (the Maps link box), so the step's one
  main action comes first. Its "भरा" for the Maps link jumps to that box on the same page (`#google-link`) instead of
  reloading the page.
- Facebook/Instagram while the Meta app is not Live: nothing changes. They are not in the Google score.

## Tests
- Stage 1 alone (other session): lint, typecheck, build ✅ · unit 509/509 (18 new) ✅ · pgTAP free trial 22/22 ✅.
- Together with Lite (2026-12-12, local server, mock providers, the real database with the e2e test users only):
  - lint ✅ · typecheck ✅ · build ✅ · unit 33 files / 530 tests ✅.
  - pgTAP, run on the remote database in transactions that were rolled back (checked afterwards: nothing stayed,
    the live function unchanged): `free_trial` 22/22 ✅ and the new `free_month_trial` 11/11 ✅ (a shop in its trial
    gets the free month, the trial row is ended, Starter's limit minus the trial's use, no second trial; a paid
    shop gets nothing and keeps its plan), both with the new migration.
  - End-to-end, Pro (Lite off): 70 passed. 1 failed + 2 did not run: the paid billing tests, which need the
    temporary mock key in Supabase Vault (removed after Stage E on purpose; "webhook secret missing in Supabase
    Vault" in the server log). Same as in every run since then.
  - End-to-end, Lite on: Lite profile, setup journey, Stage E, sign-in and stage 1: 14 passed, 4 skipped (the trial
    is Pro only; mobile sign-in is off). Lite on + Meta not Live (as in production): Meta-pending setup, Lite
    profile and stage 1: 7 passed, 1 skipped (the trial). Pro-only suites are not run on a Lite server: a new
    owner sees the Pro gate there, as designed.
  - New suite `competitor-stage-1.spec.ts`: the status picture is a real 1080 × 1920 JPEG from today's post (Pro
    Home, Lite home) and a post's page; the Google score is 20 → 45 after saving the Maps link and its "Fix" jumps
    to the link box; the trial starts with no card, shows the days left on Billing and Home, is a plain `trial`
    row of exactly 7 days, cannot be started twice and owners cannot change it.
  - Phone check at 360 px in mr, hi and en (Pro: home, post page, billing, trial confirm, billing during the
    trial, home trial card, Google step, My Dukaan; Lite: home, Google step): axe 0 problems, no sideways
    scroll, every new button at least 44 px; only the hidden skip link and the hidden logo file input are smaller
    (as before).
  - Test data removed after every run (checked with SQL: 0 test shops, 0 subscriptions, 0 trials, 0 files). The
    media suite left one voiceover file in a sub-folder; its clean-up now removes sub-folders too.

## Owner to-dos
- `20261212031302_free_trial.sql` applied to the database on 2026-12-12 (owner's yes); advisors show only the
  known kinds.
- **Live since 2026-12-12** (owner: "हो, शब्द मंजूर, migration लाव आणि main वर deploy कर"): the 45 words
  ([COMPETITOR_FEATURES_STAGE_1_MARATHI.md](COMPETITOR_FEATURES_STAGE_1_MARATHI.md)) approved,
  `20261212062933_free_month_ends_trial.sql` applied (advisors: only the known kinds), release `703ce39` on
  production. Checked on production with the e2e test users: Lite smoke 1/1; WhatsApp Status picture from the Lite
  home and the Google score 2/2 (trial skipped: Pro only); no runtime errors; test data removed (SQL: 0 shops,
  0 subscriptions, 0 trials, 0 files).
- After the deploy: share a poster to WhatsApp Status from a real phone (the share menu only opens on a phone).
