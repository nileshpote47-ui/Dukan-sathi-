# Competitor features — stage 1 (2026-12-12)

Owner's request (2026-12-12): add the features competitors have, starting with stage 1 of the feature list
(WhatsApp Status, 7-day free trial, Google profile score). Stages 2 and 3 are not started.

## 1. One tap to WhatsApp Status
- "WhatsApp स्टेटसला ठेवा" on a post's page and on the home "today's post" card.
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

## Tests
lint, typecheck, build ✅ · unit 509/509 (18 new) ✅ · pgTAP free trial 22/22 ✅ (remote, rolled back; verified
nothing stayed) · end-to-end: not run here (no test login in this session).

## Owner to-dos
- Migration applied to the database on 2026-12-12 (owner's yes); advisors show only the known kinds.
- Try on the preview: share a poster to WhatsApp Status from a phone; look at the Google score; start a trial on
  a test shop once the migration is applied.
