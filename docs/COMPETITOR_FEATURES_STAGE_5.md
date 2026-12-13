# Competitor features — stage 5: festival offer, refund line, launch docs (2026-12-13)

Owner's request (2026-12-13): "lets do remaining work". Their answers (each the recommended option):
- One-time payments (the ₹1,049 setup and the ₹199 website year): **not refunded once the service has started**;
  full refund for a double charge or when we could not start ("सुरू झाल्यावर परत नाही"). Same idea as the monthly plans.
- Uptime monitor: **UptimeRobot** (free); the owner creates the account, I write the steps.
- Meta App Review pack: **yes, prepare it**; the owner submits it.
- After this stage, in order: उधारी वही, Email reminders, nearby-shop comparison (each starts with the owner's
  decisions).

No migration, no AI, no credits, no new vendor and no new public key. Marathi words, **approved by the owner on 2026-12-13** ("ho, shabd manjur, main var deploy kar"):
[COMPETITOR_FEATURES_STAGE_5_MARATHI.md](COMPETITOR_FEATURES_STAGE_5_MARATHI.md) (25 new, none changed).

## 1. "सणाची ऑफर" (festival offer prep)
- **When:** from `FESTIVAL_OFFER_DAYS_BEFORE` (7) days before a festival until the festival day (`festivalsForOffer()`,
  `lib/customers/festival-offer.ts`), only festivals of the shop's group (`exampleGroupFor()`, the same rule as the
  ideas; `FESTIVALS` in `lib/config/festivals.ts`, calendar until 2027-10-31). Today is an India-time day key from
  `festivalToday()` (`lib/customers/festival-today.ts`, server only).
- **Home card:** `FestivalOfferHomeCard` (`components/customers/festival-offer-home-card.tsx`) on Lite and Pro Home,
  before the birthday card, for the nearest festival: "{festival} • {n} days left" (or "today") and "Make the offer" →
  `/dashboard/customers/festival?f=<slug>`. No database read.
- **Page:** `/dashboard/customers/festival` (Lite and Pro, no `proOnly()`; `FESTIVAL_OFFER_PATH`). Outside the window
  an empty state names the next festival. With more than one near festival, chips choose it (`?f=` picks the first
  one; an unknown or far festival in the link falls back to the nearest).
  1. **Write your offer:** one box (at most `FESTIVAL_OFFER_LINE_MAX` = 120 letters), kept per festival only on the
     owner's phone (`localStorage` `ds-fest-offer-<slug>`).
  2. **Picture and WhatsApp status:** the festival wish picture drawn in the browser with `layoutGreeting()` (title =
     the approved `greet.festival.<slug>` in the shop's post language, line = the owner's offer word for word after
     `cleanOfferLine()`, else the usual `greet.festival.line`), shop name and phone; post or status size; share or
     download (`festival-offer` file name).
  3. **Send the offer to customers:** the message is `festivalOfferMessage()` (wish + offer + "— shop"), with the stop
     line always added by `offerText()`. One `wa.me` link per customer who still wants messages
     (`CustomerSendList`, ticks per message in `ds-fest-offer-sent`). Without an offer the buttons stay off. Without
     customers the step links to "माझे ग्राहक".
- **Shared code:** the send list of stage 3 ("ग्राहकांना ऑफर पाठवा") moved to `components/customers/send-list.tsx`
  (`CustomerSendList`, `useStored`, `parseStored`, `writeStored`); `OfferSender` uses it unchanged.
- **Tests' date:** `FESTIVAL_TEST_TODAY=YYYY-MM-DD` fixes the day for local tests only; it is ignored whenever
  `VERCEL` is set (every Vercel deployment).

## 2. Refund line for one-time payments
- `/refund-policy`: the intro names the two one-time payments; a new part "One-time payments (setup and website
  year)": the setup is not refunded once started (it starts at payment: the Automatic setup opens at once); a website
  year is not refunded once that year has started (the first on the day the website first goes public, a renewal
  when the year before it ends); full refund for a double charge or when we could not start the setup or put the
  website up, within 30 days. Summary line `legal.refund.s5` (en/mr/hi), without prices (prices are data).
- `/terms` "Plans and payments": one line that the setup and website years are one-time payments that do not renew
  and are not refunded once started. `siteConfig.policiesUpdated` → 2026-12-13.

## 3. Launch docs
- **AI pictures are on in production** (checked 2026-12-13: the live pricing page lists "3 AI pictures a month" and
  up without "Coming soon"). `docs/DEPLOYMENT.md` launch checklist and the `PROJECT_PHASES.md` header now say so.
- **UptimeRobot:** [UPTIMEROBOT.md](UPTIMEROBOT.md), Marathi steps for the owner: an HTTP(s) monitor on
  `https://dukaansathi.co.in/api/health` every 5 minutes with email alerts (optional: the home page, and a keyword
  monitor for `"status":"ok"`), and what to do when an alert comes. Free plan checked 2026-12-13: 50 monitors,
  5-minute checks; UptimeRobot's help pages say it may be used for business.
- **Meta App Review:** [META_APP_REVIEW.md](META_APP_REVIEW.md) refreshed: a Marathi guide for the owner (section 0),
  the screencast and reviewer steps with today's screen names (Pro, My Dukaan → Connected accounts, the "Post"
  sheet, "Post now"), the reviewer account on a complimentary Growth plan set to Pro and English, `META_APP_LIVE=on`
  after approval, and a note not to ask for Inbox permissions yet. The six permissions and their texts are unchanged
  (checked against `CONNECTOR_SCOPES.meta` and `services/publishing/providers/meta.ts`).

## Checks (2026-12-13, local server, mock providers, production database, test users only)
- lint pass; typecheck pass; unit 37 files, 624/624 (new `tests/unit/competitor-stage-5.test.ts`, 15); build pass.
- e2e Pro with `FESTIVAL_TEST_TODAY=2026-12-20`: stage 5 2 passed + 1 skipped (the "today" check runs without the
  fixed date); stages 2–4 19/19 (stage 3's offer sending after the shared-list move included). Pro without the fixed
  date: stage 5 "today" check 1/1. Lite with the fixed date: stages 3–5 14 passed + 1 skipped.
- Phone check 360 px (Lite mr, Pro hi and en): Home card, offer page empty and written, status size, refund policy,
  Terms. No sideways scrolling, no axe violations; the only small target is the known skip link. Screenshots looked
  at: picture, message preview and Home card read well in Marathi and English.
- Test data removed (checked with SQL: 0 test shops, customers, offerings, setup rows, websites). No real shop touched.

## Deployed (2026-12-13)
- Owner's yes: "ho, shabd manjur, main var deploy kar". `main` fast-forwarded `dfe889d` → `35984f8`; Vercel production
  deployment `dpl_7fDpGuMoPf2eFMrsdBwH7GKDK1CB` READY; `/api/health` reports release `35984f8`.
- On https://dukaansathi.co.in with Lite on: stages 3–5 e2e 13 passed + 2 skipped (the stage 5 fixed-date journey
  needs `FESTIVAL_TEST_TODAY`, which Vercel ignores; its "today" check passed: no festival in the next 7 days on
  2026-12-13, no Home card); stages 1 + 2 9 passed + 1 skipped (the trial is Pro only). The refund policy shows the
  one-time payments part and "Last updated: 13 Dec 2026".
- No runtime errors in the hour after the deploy. Test data removed (checked with SQL: 0 test shops, customers,
  offerings, setup rows, websites, referral codes). No real shop touched.
- The festival card first appears on production on 18 December 2026 (Christmas).

## Not done here (owner's steps or later stages)
- The owner: approve the words; UptimeRobot account; Meta App Review submission; the real ₹1,049 test; Search
  Console sitemap; WhatsApp/Google approvals; SMS provider + DLT; registrar choice.
- Next stages, each starting with the owner's decisions: Email reminders (needs a Resend key in Vercel), then
  nearby-shop comparison (needs a Google Places key). उधारी वही was dropped by the owner on 2026-12-13 ("udhari vahi
  nako": a credit book would have to offer everything OkCredit / Khatabook do); nothing of it was built.
