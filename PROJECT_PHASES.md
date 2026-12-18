# Dukaan Sathi — Project Phases

This file is the development ledger. Read it before starting any work.
Never mark a future phase complete. Never repeat a completed phase.

| Phase | Name | Status |
|---|---|---|
| 1 | Foundation | **COMPLETED** |
| 2 | Core Dashboard & Content Workflow | **COMPLETED** |
| 3 | AI Content Engine | **COMPLETED** |
| 4 | Media / Reel / Video Engine | **COMPLETED** |
| 5 | Subscriptions, Credits & Billing | **COMPLETED** |
| 6 | Social / WhatsApp / Publishing | **COMPLETED** |
| 7 | Analytics, Admin & Business Intelligence | **COMPLETED** |
| 8 | Production Hardening & Launch | **COMPLETED** |
| 9 | UX Refresh & AI Studio (requested after launch) | **IN PROGRESS** — Stages 1, 2, 3a, 3b, reel video (MP4), Autopilot reels, carousels and the dashboard redesign completed |
| 10 | DukaanSathi Lite & Pro — simple UI/UX (requested 2026-12-08) | **IN PROGRESS** — Stage A (UI/UX audit) completed; Stages B (simple design system) and C (mobile/email sign-in, Lite/Pro modes, Lite profile) built, checked and deployed; Stage F (simplify Pro) built and checked, words approved and Inbox kept off the bottom tabs (owner, 2026-12-11), deployed 2026-12-11; Stage D (setup journey, written guides, one-page website, Review QR, AI "ask") built and checked, words approved and deployed 2026-12-11; Stage E (Lite payment ₹1,049, website year ₹199, free Starter month, domain interface) built and checked, words approved, paid tests passed and deployed 2026-12-11; Lite launch work (Meta not Live does not block the setup, finish mark server-only, full Phase 10 check) built and checked, words approved and deployed 2026-12-12; **Lite is on in production** (`LITE_MODE=on`, 2026-12-12); mobile sign-in stays off until SMS is ready |

**Product status: PRODUCTION_READY** (code, infrastructure, security, operations). **Roadmap: ALL_PLANNED_PHASES_COMPLETED.** Taking paying customers needs the owner-side launch steps in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#launch-checklist) (done: Supabase Pro, Razorpay live, custom SMTP + email confirmation, AI pictures on; left: Meta App Review — pack in [docs/META_APP_REVIEW.md](docs/META_APP_REVIEW.md) — and the uptime monitor, steps in [docs/UPTIMEROBOT.md](docs/UPTIMEROBOT.md)).

---

## FEATURE CLEANUP — STAGE 4: simpler features (owner's choices 2026-12-17, "हो, preview बनव" 2026-12-18)

**Status: LIVE 2026-12-18 on the owner's yes ("Live करा", after checking the preview); built on `cleanup/stage-4-simplify` (e670924). No database change.**
- AI picture (paid, often failed): offered on the poster only, no longer in the reel or carousel picture pickers.
- AI video: only the folded Premium card on the reel page; the note for other plans is gone.
- Calendar: the weekly posting times fold away once set (open while none are set).
- Referral: the numbers card shows only once someone joined with the owner's link.
- Already simple, unchanged: reel and carousel (folded in stages 11/34), ideas (capped), Create (one box, stage F), festival message, review reply, help/settings/promise.
- Plans, trial and setup prices: unchanged, waiting on the owner's decision.

---

## FEATURE CLEANUP — STAGE 3: seven merges (owner's choices 2026-12-17, "सुरू करा" 2026-12-18)

**Status: LIVE 2026-12-18 on the owner's yes ("हो, live कर"); built on `cleanup/stage-3-merges` (529a832), checks and preview passed first. No database change.**
1. One app instead of Lite and Pro: `lib/modes`, the Lite home and Lite My Dukaan, the Lite | Pro switch and the "हे Pro मध्ये आहे" screen are removed; every owner gets the full menu. Home shows "आता हे करूया" (next profile/setup step, `components/home/setup-next-card.tsx`) until the details and the setup journey are done. Help is in the menu. `LITE_MODE` now only chooses the sign-up (one question per screen, `lib/config/onboarding.ts`); `profiles.preferred_mode` stays but is not read.
2. Rate card picture + WhatsApp list, 3. one QR stand with the UPI, review and join QR codes, 4. festival posters + greetings: the ready tools are four tiles (`READY_GROUPS` in `lib/config/ready.ts`); the other tools are tabs on the same pages (`ReadyHeader tool=`).
5. Posts + photos: "माझ्या पोस्ट" with a photos tab; 6. numbers + weekly summary: "माझा हिशोब" with a weekly tab (`MERGED_SECTIONS` in `lib/config/navigation.ts`, tabs `components/ui/section-tabs.tsx`).
7. The local fair ("जत्रा / उत्सव") moved from the customers page to the Calendar as "माझ्या गावचा सण" (`components/customers/local-event-calendar-card.tsx`).
Every page keeps its address. e2e specs that switch Lite (`E2E_LITE`) are out of date.

---

## FEATURE CLEANUP — STAGE 2: farm parts deleted (owner's yes "Delete करा", 2026-12-17)

**Status: LIVE 2026-12-18 on the owner's yes ("Live करा"). Code merged to main (e3a5bc8); drop migration `20261218055206_drop_crops_and_agri.sql` applied to production after the deploy was READY (file renamed to the version Supabase recorded).** Deleted: farmers' crops and crop reminders (stage 29: pages, components, lib, data, services, validation, words, tests) and the crops column of the customer file (stage 31). Migration drops `customer_crops`, `crop_reminder_steps` and their functions, and the 9 Smart Crop Saathi `agri_*` tables. Backup first (project files, `dukaansathi-backup-2026-12-17`: the schema and seed migrations with every agri row, and the 2 crop reminder rows; `customer_crops` had 0 rows).

---

## FEATURE CLEANUP — STAGE 1: hide and remove (owner's choices 2026-12-17)

**Status: MERGED to main on the owner's yes ("Live करा", 2026-12-17); no database change.** The owner picked every feature's fate on the page "DukaanSathi features: काय ठेवायचं". Hidden (code and data kept): Google Business Profile and YouTube channels, birthdays, customer groups, customer CSV file, last visit, "परत या" message, nearby comparison, Synqora study. Removed from every screen: Inbox (page deleted), farmers and crops with crop reminders and the crops CSV column (code and tables deleted in the next step after the owner's yes, with the 9 Smart Crop Saathi tables, backup first). One place: `lib/config/hidden.ts`. Details: [docs/FEATURE_CLEANUP_STAGE_1.md](docs/FEATURE_CLEANUP_STAGE_1.md).

---

## COMPETITOR FEATURES — STAGE 35: yearly plans — 12 months for the price of 10 (requested 2026-12-16)

**Status: DEPLOYED to production 2026-12-16 (release `2673682`; production e2e stages 35 + 1 + 13 6/6, no runtime errors, test data cleaned up (0 left)). The yearly button says "लवकरच" until the owner creates the three Razorpay yearly plans and sets `RAZORPAY_PLAN_*_YEARLY` in Vercel.** Report feature 30, the owner's answer "हो: 12 महिने = 10 महिन्यांची किंमत". Yearly prices are plan data (`billing_plans.yearly_price_paise`): Starter ₹1,990, Growth ₹4,990, Premium ₹9,990 (Free none).

What the owner sees:
- Pricing and Billing have a "दर महिना | दर वर्षी" switch.
- Yearly cards show the price per year, "12 महिने, 10 महिन्यांच्या किमतीत", the saving, and that limits still come every month.
- The yearly button opens Razorpay with a yearly plan (`RAZORPAY_PLAN_*_YEARLY`, checked for period, interval, amount and currency before checkout). It shows "लवकरच" until the owner creates those plans.

Rules (decided on the standing go-ahead):
- Credits stay monthly.
- Monthly → yearly starts at once; the monthly subscription is cancelled by the existing webhook rule.
- A paid year blocks other plans until it ends.
- The free Starter month can continue yearly from its end.
- The trial stays monthly.
- A started year is not refunded (Refund policy and Terms updated, `policiesUpdated` 2026-12-16).

The interval lives in `business_subscriptions.billing_interval`. It is set only by `billing_apply_subscription_event()` from the signed webhook's notes, never changed later, and the yearly amount is checked. Migration `20261216180348_yearly_plans.sql` (applied to production 2026-12-16; pgTAP yearly_plans 22/22 + billing 36/36, rolled back; no new advisor warning).

Checks (2026-12-16):
- lint, typecheck and build pass; unit 1040/1040.
- e2e on a local Pro server: stage 35 3/3 (including a temporary yearly subscription), stage 1 3/3, stage E payments 2/2.
- Phone 360 px in Marathi.
- Test data cleaned up (0 left).

Words: [docs/COMPETITOR_FEATURES_STAGE_35_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_35_MARATHI.md) (17 new, 2 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_35.md](docs/COMPETITOR_FEATURES_STAGE_35.md).

Another session ("Smart Crop Saathi") applied its own migrations `20261216175652_smart_crop_kb`, `20261216175751_smart_crop_sources_seed` and `20261216180050_smart_crop_banana_seed` (`agri_*` tables) to the same production database on 2026-12-16. They were not in this repository and stage 35 did not touch them; feature cleanup stage 2 later dropped them on the owner's yes (2026-12-18, backup first).

## COMPETITOR FEATURES — STAGE 34: reel and carousel — every function checked, simpler screens (requested 2026-12-16)

**Status: DEPLOYED to production 2026-12-16 (release `52830f0`; production e2e stages 1 + 13 5/5 with Lite on, no runtime errors, test data cleaned up (0 left)).** The owner's request: "carosoual ani reel cha ux ui check kar ani to user frendly kar ekdam sopa use karayla ani pratek function vyavsthith kam kartay ka te check kar". A temporary walkthrough as test owner A in Marathi at 360 px made one reel and one carousel from start to finish (scenes, more options, save, video, show people; slides, save, show people) with no page errors before or after. What changed:
- The post's page starts with a "पुढची पायरी" card: steps "सीन → व्हिडिओ → लोकांना दाखवा" or "स्लाइड्स → लोकांना दाखवा", and one big button (make scenes / make video / make carousel / लोकांना दाखवा). The bottom links and the header's second publish button are hidden while it shows.
- The same steps show at the top of both editors.
- The reel video card's main button always moves forward ("रील लोकांना दाखवा"). A draft is first marked ready (`setContentStatus`, `STATUS_TRANSITIONS`). "Make again" and "Download" sit one below the other on a phone.
- The publish page offers "दाखवायला तयार करा आणि पुढे चला" for a draft instead of a dead end.
- Voice, music and the Premium AI video are folded inside the video card above "व्हिडिओ बनवा". The four lines that said "open it below the scenes" were removed.
- Each open scene shows duration, text, what to say and the picture. Scene type, transition and the AI picture prompt are inside "या सीनचे अजून पर्याय".
- The scene preview is folded once a video exists.
- The carousel's move arrows are labelled "जागा बदला".

No rule, credit, database, AI, rendering, upload or publishing change. New `components/media/make-steps.tsx` and `components/content/go-publish-button.tsx`.

Checks (2026-12-16):
- lint, typecheck and build pass; unit 1029/1029.
- e2e on a local Pro server: media 8/8, carousel 3/3, reel-video 3/3, content 7/7, stage 10 3/3, walkthrough 2/2.
- On a temporary Premium subscription: ai-video 2/2, publishing 10/10.
- Lite server: lite 4/4, stage 1 2/2, stage 13 3/3.
- Test data cleaned up (0 left).
- Phone heights at 360 px: reel with a video 2813 → 2326 px.

Words: [docs/COMPETITOR_FEATURES_STAGE_34_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_34_MARATHI.md) (10 new, 1 changed, 4 removed). Details: [docs/COMPETITOR_FEATURES_STAGE_34.md](docs/COMPETITOR_FEATURES_STAGE_34.md).

## COMPETITOR FEATURES — STAGE 33: QR join page — customers add themselves (requested 2026-12-16)

**Status: DEPLOYED to production 2026-12-16 (release `7d1eb12`; production e2e stages 33 + 4 + 24 13/13, test data cleaned up (0 left), no runtime errors).** The owner's request: a customer who scans the "join for offers" QR and asks for offers must land in "माझे ग्राहक" by themselves. WhatsApp gives the app no incoming messages, so the QR (join tool, QR stand, A4 print) now opens the shop's join page `/j/<code>` (public, noindex, in the shop's post language): the customer types their own Indian mobile (name optional) and taps "हो, मला ऑफर पाठवा" (consent line names the shop and STOP); the server adds them at once as "QR स्कॅन करून स्वतः जोडले" (`opt_in_source = 'qr_join'`), never changing a customer already listed (a "said no" customer stays "no"), never past 500; then an optional hello on WhatsApp. Limits per address, number and shop as keyed hashes (fail closed), a honeypot field, nothing logged about the customer. The owner's tool shows how it works, the join count, the customers' page and "नवीन QR बनवा" (the old code then shows "gone"); old printed QRs still work the old way. Migrations `20261216152510_qr_join.sql` + `20261216153734_qr_join_language.sql` (applied to production; pgTAP 35/35 rolled back). No AI, no credits, nothing sent by the app, nothing to Synqora. Checks (2026-12-16): lint, typecheck, build pass; unit 1029/1029; e2e local Pro stages 33 + 4 + 24 13/13, Lite 13/13 + stages 3, 22, 27, hardening 23/23; phone 360 px in Marathi. Words: [docs/COMPETITOR_FEATURES_STAGE_33_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_33_MARATHI.md) (35 new, 3 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_33.md](docs/COMPETITOR_FEATURES_STAGE_33.md).

## COMPETITOR FEATURES — STAGE 32: "जत्रा / उत्सव ऑफर" — local fair offer (requested 2026-12-16)

**Status: DEPLOYED to production 2026-12-16 (release `065342b`; production e2e stages 32 + 5 5/5, test data cleaned up (0 left), no runtime errors).** The owner's choice "a b c d", item c (report feature 11, "जत्रा, उत्सवानुसार offer सूचना"). A new page "जत्रा / उत्सव ऑफर" (`/dashboard/customers/jatra`, Lite and Pro, every plan): the owner notes the town's own fair, yatra or festival in their own words with its days (2–40 letters, at most 15 days, not over, within a year, at most 20 ahead; the app never suggests fairs, dates or offers). From 7 days before until the last day the stage 5 offer maker makes the picture "{event} निमित्त हार्दिक शुभेच्छा" with the owner's own offer line and the message for customers who still want messages (one `wa.me` link each, stop line always added); a Home card shows only then; cards on "माझे ग्राहक" and the festival offer page. New table `local_events` (migration `20261216115558_local_events.sql`, applied to production; RLS select/insert/delete own rows, no update; checks and triggers for the limits; pgTAP 25/25), rate limit `local_event`, privacy page line. No AI, no credits, nothing sent by the app, nothing to Synqora. Checks (2026-12-16): lint, typecheck, build pass; unit 1016/1016 (stage 32 20/20); e2e local Pro stage 32 4/4 + stages 5, 3, 29, 30; local Lite stage 32 4/4, stages 3 + 29 12/12, 30 2/2, 5 1/1; phone 360 px in Marathi. Words: [docs/COMPETITOR_FEATURES_STAGE_32_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_32_MARATHI.md) (33 new). Details: [docs/COMPETITOR_FEATURES_STAGE_32.md](docs/COMPETITOR_FEATURES_STAGE_32.md).

---

## COMPETITOR FEATURES — STAGE 31: "पिकं CSV फाइलमध्ये" — crops in the customer file (requested 2026-12-16)

**Status: DEPLOYED to production 2026-12-16 (release `abcfb1b`; production e2e stages 31 + 22 9/9, test data cleaned up (0 left), no runtime errors).** The owner's choice "a b c d", item b. Farm shops (`isFarmShop()`) and shops that noted a crop get a "पिकं" column after "शेवटची भेट" in the customer file (stage 22): "कापूस 2026-06-15; सोयाबीन 2026-07-01", in the owner's language, also in the empty sample. A picked file's crops are read only for customers new to the list, matched ONLY by the app's crop words of every language (sent from the server) and a short list of common other names (never guessed), days from 2020 until today (year or day first), at most 5 per customer, repeats once; unreadable crops are counted in one note and left out; the preview shows each customer's crops. The server checks them again (`fileCropsSchema`) and notes them in `customer_crops` for the customers just added (if that fails the customers stay and the owner is told). No migration, nothing uploaded or stored, no AI, no credits, nothing to Synqora. CLAUDE.md stage 22 and 29 rules updated. Checks (2026-12-16): lint, typecheck, build pass; unit 996/996 (stage 31 17/17); e2e local Pro stages 31 + 22 9/9, stages 28, 29, 30 12/12; local Lite stages 31, 22, 29 14/14; phone 360 px in Marathi. Words: [docs/COMPETITOR_FEATURES_STAGE_31_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_31_MARATHI.md) (5 new). Details: [docs/COMPETITOR_FEATURES_STAGE_31.md](docs/COMPETITOR_FEATURES_STAGE_31.md).

---

## COMPETITOR FEATURES — STAGE 30: "परत या मेसेज" — come back message (requested 2026-12-16)

**Status: DEPLOYED to production 2026-12-16 (release `7496dba`).** On production with Lite on: health shows the release, the page asks for sign-in, e2e stages 30 + 28 7/7; no runtime errors; no test data left (checked with SQL, no real shop touched). From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P3, feature 19 "30 ते 60 दिवस न आलेल्यांना \"परत या\"", status "अंशतः": stage 28 showed the customers away but had no ready "come back" message), the owner's choice "a b c d" (all four next items). A new page "परत या मेसेज" (`/dashboard/customers/comeback`, Lite and Pro, every plan) lists the customers who still want messages and whose last noted visit was 30+ days ago, the shortest time away first (the report's 30–60 day customers on top; days shown to the owner only), each with a ready message in the shop's post language: "नमस्कार {name}! बऱ्याच दिवसांत आपली भेट झाली नाही. एकदा दुकानात नक्की या, आम्ही तुमची वाट पाहतो आहोत." + the owner's own optional line word for word + "— {shop}" + the stop line; "पाठवा" opens the owner's own WhatsApp (`wa.me`), one customer at a time; group chips; the line and ticks stay on the phone (removed on Log out). On "माझे ग्राहक" the away chip's first button is now "परत या मेसेज पाठवा (n)" (the offer button stays). The number of days and the date are never in the message; no offer is invented; no migration, nothing stored or sent by the app, no AI, no credits, nothing to Synqora. CLAUDE.md rule added. Checks (2026-12-16): lint, typecheck, build pass; unit 979/979 (stage 30 11/11, two older send-list checks updated); e2e local Pro stage 30 2/2 + stages 3, 20, 21, 23, 28, 29 (31 passed), local Lite stages 30 + 28 7/7; phone 360 px in Marathi. Words: [docs/COMPETITOR_FEATURES_STAGE_30_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_30_MARATHI.md) (15 new). Details: [docs/COMPETITOR_FEATURES_STAGE_30.md](docs/COMPETITOR_FEATURES_STAGE_30.md).

---

## FULL CHECK OF THE WHOLE APP — V4 (2026-12-16)

**Status: DONE — every built feature checked again after stages 23–29; no app bug found, no app code changed** (only the e2e README got two run notes). Owner's choice "पूर्ण app ची पुन्हा तपासणी" after stage 29.
- **Code checks:** `npm audit` 0 (production and development), lint, typecheck, unit 968/968 (60 files), build pass.
- **Database:** all 62 migrations apply cleanly to a fresh local database; `npm run test:db` on it: 39 files, **842/842**. Production: 44 `public` tables, every one with row-level security; every definer function sets `search_path`; no `true` policies; visitors can write nothing; nobody holds TRUNCATE/TRIGGER/REFERENCES; latest migration `20261216052511`; the five cron jobs had no failed run in 7 days (10,306 runs); no test webhook key in the Vault. Security advisors: only the known kinds (11 internal tables with no policies; definer functions stopped by the server secret, Razorpay's signature, the owner check or the approved snapshot). Performance advisors: information only (12 indexes not used yet, the Auth connection setting).
- **e2e on a local Pro server with the test providers:** 163 passed (every suite; 22 skipped — each needs another setting: Premium or the Free plan, the billing test webhook key that is kept out of production on purpose, `PHONE_LOGIN=on`, an admin test account, a fixed festival date, Google off, Synqora off, Lite on, Facebook pending, or a prepared published website) + Premium suites with a temporary Premium subscription for the test shop only: publishing 10/10, Autopilot 3/3, AI video 2/2, reel video 3/3. The Premium suites now run with `--timeout 400000` so their setup waits long enough for the subscription (README).
- **e2e on a local Lite server (Facebook approval pending, Synqora off as on production):** 108 passed (Lite profile, setup journey, Meta pending, hardening, stages 1–29; 12 skipped for the same kinds of reasons) + the festival offer journey with a fixed date (2/2). Stage 19 on a Synqora-off server is run without the test Synqora key: with the key the test expects a Synqora-on server, while the closed callback rightly answers 404 (test setup, not an app fault; README).
- **e2e on production** (Lite on, no Google key; no AI, no payment, no email, no reminder runs): hardening + stages 1–5, 8, 15, 16, 19–29 — 81 passed, 12 skipped (they need a local test server). Health `547aca5`.
- **Production logs (24 h):** one "Gemini unavailable (503, high demand)" on an owner's own tap on 2026-12-15 18:41 (credit given back; the owner's next tap 9 s later worked) and the known `web-push` `url.parse()` warning on the hourly reminder. Test data removed (checked with SQL: no e2e shops, customers, crops, crop reminders, offerings, subscriptions, phones, studies, posts or files left; no AI credit used by the tests; no real shop touched).
- **Left for the owner (their accounts):** unchanged — `GOOGLE_PLACES_API_KEY`, `RESEND_API_KEY`, UptimeRobot, Meta App Review, Search Console sitemap, one real ₹1,049 payment test, SMS + DLT for mobile sign-in, Google Business Profile API approval, a domain registrar, and Synqora's side of the study (deploy).

---

## COMPETITOR FEATURES — STAGE 29: "शेतकरी आणि पिकं" — farmers' crops and crop reminders (requested 2026-12-16)

**Status: DEPLOYED to production 2026-12-16 (release `1de5a48`).** On production with Lite on: health shows the release, both crop pages ask for sign-in, e2e stage 29 5/5; no runtime errors; no test data left (checked with SQL, no real shop touched). From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P2, features 26 "शेतकरी यादी" and 27 "पीक reminder"), the owner's choice "शेतकरी यादी + पीक reminder". A new page "शेतकरी आणि पिकं" (`/dashboard/customers/crops`, Lite and Pro, every plan; card on "माझे ग्राहक", "+ पीक जोडा" under each customer): the owner notes which crop a customer grows (25 crops common in Maharashtra + "इतर पीक") and the sowing or planting day (orchards: bahar or pruning day; 2020 until today; up to 5 per customer), and writes the shop's own reminder plan ("माझा पीक reminder आराखडा", `/plan`: per crop, after 1–365 days from sowing, one line in the owner's own words; up to 12 per crop; a preview shows what the farmer gets). On the right day "आज पाठवायचे reminder" has each farmer's message ("नमस्कार {name}! तुमच्या {crop} पिकाच्या लागवडीला आज {days} दिवस झाले. {owner's line} — {shop}" + the stop line) with "पाठवा" opening the owner's own WhatsApp (`wa.me`), one at a time, only to customers who still want messages; a missed reminder stays 3 more days; the next 7 days are listed; "पाठवलं" ticks only on the phone. Home (Lite and Pro) shows a card on days with reminders. Farm shops (agri inputs, nursery, farm equipment) always see the card; others once they note a crop. The app gives no farming advice (the plan starts empty; the page says so); nothing is sent by the app, nothing goes to Synqora, no AI, no credits; the customer file (CSV) is unchanged. Privacy Policy names the new detail. Migration `20261216052511_customer_crops` (applied to production): `customer_crops` (contact + crop + day; composite foreign key to the owner's customer, guard trigger for days after India-time today, 5-per-customer statement trigger, no UPDATE) and `crop_reminder_steps` (business + crop + day 1–365 + one line of 3–200 letters, 12-per-crop statement triggers), owner RLS per operation. CLAUDE.md rule added. Checks (2026-12-16): lint, typecheck, unit 968/968 (new 16; config-sync checks the crop lists), build pass; pgTAP 32/32 on production (rolled back) + global grant checks 4/4; advisors: nothing new; e2e local Pro stage 29 5/5 + customer stages 3, 4, 5, 20, 21, 22, 23, 27, 28 40/40 (2 festival-day tests skipped), local Lite stages 29, 28, 3, 4, 5 24 passed; phone 360 px in Marathi. Words: [docs/COMPETITOR_FEATURES_STAGE_29_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_29_MARATHI.md) (105 new). Details: [docs/COMPETITOR_FEATURES_STAGE_29.md](docs/COMPETITOR_FEATURES_STAGE_29.md).

---

## COMPETITOR FEATURES — STAGE 28: "शेवटची भेट" — a customer's last visit (requested 2026-12-16)

**Status: DEPLOYED to production 2026-12-16 (release `9c96134`).** On production with Lite on: health shows the release, `/dashboard/customers` asks for sign-in, e2e stage 28 5/5; no new runtime errors; no test data left (checked with SQL, no real shop touched). From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P2, feature 16 "ग्राहक यादी (वाढदिवस, शेवटची भेट)": birthdays existed since stage 4, the last visit was missing), the owner's choice "ग्राहकाची शेवटची भेट". On "माझे ग्राहक" (Lite and Pro, every plan) each customer shows "शेवटची भेट: आज / काल / 12 दिवसांपूर्वी (date)" and, from 30 days, "बरेच दिवस आले नाहीत"; "आज आले" notes today's visit with one tap (hidden once noted); the edit form has a date field (2020 until today) and "तारीख काढा". A banner counts the customers who still want messages and have not come for 30+ days and opens a new chip "30+ दिवस न आलेले (n)" next to the group chips, with "त्यांना ऑफर पाठवा (n)" to the offer page on the same chip; the chip is on every "send to my customers" list (offer, festival offer, item list, review ask), sending still one customer at a time through `wa.me` with the stop line. The customer file gains a "शेवटची भेट" column (download YYYY-MM-DD; import YYYY-MM-DD or day-first for new customers only, wrong or future days left out and counted). The Privacy Policy names the new detail (`legalUpdated` 2026-12-16). Decisions (owner can change): 30 days; only a date (newest replaces old); a customer with no noted visit is never "away"; visits can be noted for customers who said no to messages (they still get nothing); never in a message or sent to Synqora; no AI, no credits. Migration `20261216043104_customer_last_visit` (applied to production): `whatsapp_contacts.last_visit_on date`, check from 2020, trigger refusing a day after India-time today. CLAUDE.md rule added. Checks (2026-12-16): lint, typecheck, unit 951/951 (new 15), build pass; pgTAP 14/14 on production (rolled back); advisors: nothing new; e2e local Pro stage 28 5/5 + customer stages 3, 4, 5, 20, 21, 22, 23, 27 35/35, local Lite stage 28 5/5 + stage 22 6/6 + stage 5 festival-day 2/2; phone 360 px in Marathi. Words: [docs/COMPETITOR_FEATURES_STAGE_28_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_28_MARATHI.md) (19 new, 3 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_28.md](docs/COMPETITOR_FEATURES_STAGE_28.md).

---

## COMPETITOR FEATURES — STAGE 27: "आमची हमी" page (requested 2026-12-15)

**Status: DEPLOYED to production 2026-12-15 (release `987e434`).** On production with Lite on: health shows the release, `/promise` answers 200 signed out, e2e stage 27 2/2 (signed out in English and Marathi, signed in from "माझे ग्राहक"); no runtime errors; no test data left (checked with SQL, no real shop touched). From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P1, feature 33 "ग्राहकांचा data दुकानाचाच, commission नाही, ही हमी — P1 बनवायचं (website वर)"), the owner's choice "अहवालातलं पुढचं P1 काम (शिफारस)". A new public page "आमची हमी" / "Our promise" / "हमारा वादा" (`/promise`, in the reader's language) with five short sections, each only how the app already works: your customers are yours (only you see the list in the app; never sold, used for ads or shown to another shop; Excel / CSV download on every plan; remove any customer; "संदेश बंद करा" stops everything; Synqora never gets customers), no commission on sales (only the plan or setup at the Pricing page's price; order button to the shop's own WhatsApp; UPI QR money straight to the shop's UPI ID), no messages from our own number (only the shop's own WhatsApp — phone or the WhatsApp Business number the owner connects — only when the owner sends or schedules, only to customers who said yes), nothing goes out without you (publish/schedule, Autopilot drafts, website preview approval), leave whenever you want (cancel in the app, no fee, posts stay, take the CSV, account deleted within 30 days on request). Linked from the footer of every public page (and the sitemap), the landing page and "माझे ग्राहक". No migration, no server write, nothing stored, no AI, no credits. CLAUDE.md rule added. Checks (2026-12-15): lint, typecheck, unit 936/936 (new 9: each promise tied to the code or policy page that keeps it), build pass; e2e on a local Pro server stage 27 2/2 + hardening 8/8 + stage 22 6/6; phone 360 px (promise and landing in Marathi, customers in English). Words: [docs/COMPETITOR_FEATURES_STAGE_27_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_27_MARATHI.md) (26 new). Details: [docs/COMPETITOR_FEATURES_STAGE_27.md](docs/COMPETITOR_FEATURES_STAGE_27.md).

---

## COMPETITOR FEATURES — STAGE 26: "WhatsApp Business" setup step (requested 2026-12-15)

**Status: DEPLOYED to production 2026-12-15 (release `61b188f`).** On production with Lite on: health shows the release, the step page sends visitors to sign in, e2e stage 26 3/3 (with the contact question tap-through); no runtime errors in the last hour; no test data left (checked with SQL, no real shop touched). From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P1, feature 1 "FB, Instagram, WhatsApp Business, Google profile setup wizard": the wizard had no WhatsApp Business step), the owner's choice "अहवालातलं पुढचं P1 काम (शिफारस)". "माझा डिजिटल सेटअप" gains a sixth, optional step "WhatsApp Business" (`/dashboard/setup/whatsapp`, Lite and Pro, both paths, listed last): what it is and why, the shop's saved details to copy, two ready messages (greeting and away, in the post language, only the shop's name), one button to the profile's contact question that comes straight back (`?back=whatsapp`), and an 8-line written guide checked against WhatsApp's own help pages (Tools tab; older app ⋮ → Business tools; back up first; one number in one app; the 6-digit code only into WhatsApp, "आम्हालाही नाही"), with "मला समजलं नाही, विचारा" and "नंतर करतो". Done = the shop's WhatsApp number is saved (the only proof the app can see; nothing else is claimed). Never required: "setup complete", the step count, the finish mark and the free Starter month are unchanged. Migration `20261215192134_setup_whatsapp_step` (applied to production) widens only the step lists (later steps, question steps, `setup_question_begin()`). CLAUDE.md "Setup journey" rule updated. Checks (2026-12-15): lint, typecheck, unit 927/927 (new 9; config-sync reads the latest step lists), build pass; pgTAP setup_journey plan 52, the stage 26 part 12/12 on production (rolled back); advisors unchanged; e2e local Pro stage 26 3/3 + setup-journey 2/2 + stage 24 5/5, Lite stage 26 3/3 (with the contact question tap-through) + setup-meta-pending 1/1; phone 360 px in Marathi. Words: [docs/COMPETITOR_FEATURES_STAGE_26_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_26_MARATHI.md) (24 new). Details: [docs/COMPETITOR_FEATURES_STAGE_26.md](docs/COMPETITOR_FEATURES_STAGE_26.md).

---

## COMPETITOR FEATURES — STAGE 25: "सणांचे पोस्टर" (requested 2026-12-15)

**Status: DEPLOYED to production 2026-12-15 (release `856d735`).** On production with Lite on: health shows the release, the page sends visitors to sign in, e2e stage 25 5/5 with stage 2 7/7; no new runtime errors (only one Gemini "high demand" 503 on Create from before this release); no test data left (checked with SQL, no real shop touched). From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P1, feature 37 "सणाचे पोस्टर एकदाच बनवून सगळ्या दुकानांना, फक्त logo/नाव बदलून"; ₹0 running cost), the owner's choice "A and B" after stage 23 (B = this library). A new ready tool "सणांचे पोस्टर" (`/dashboard/ready/festivals`, Lite and Pro, every plan) gives a ready poster for every festival and special day of the next year, soonest first (32 for a Maharashtra shop now; "सगळे दाखवा"), in three designs ("सणाचे रंग", "हलका", "माझ्या दुकानाचे रंग"), post or status size, shared or downloaded as a JPG; the shop's name, phone/place and logo are filled in. Each occasion has its own drawing made from shapes in code (28 drawings: diyas, kite, tricolour, gudi, rakhi, modak, dandiya, charkha, …; never deities, people or downloaded pictures) and only the approved greetings in the post language. A festival in the festival-offer window links to its offer page; "शुभेच्छा" links here. No migration, no server write, nothing stored, no AI, no credits. CLAUDE.md rule added. Checks (2026-12-15): lint, typecheck, unit 918/918 (new 13), build pass; e2e on a local server stage 25 Pro 5/5 and Lite 5/5 (Lite with a fixed date 2026-12-20: the Christmas offer link), regression Pro stages 2 + 5 + 24 13/13 (2 skipped: need the fixed date), Lite stages 2 + 5 9/9; all 32 posters drawn (mr) and checked by eye, plus light and brand samples. Words: [docs/COMPETITOR_FEATURES_STAGE_25_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_25_MARATHI.md) (15 new). Details: [docs/COMPETITOR_FEATURES_STAGE_25.md](docs/COMPETITOR_FEATURES_STAGE_25.md).

---

## COMPETITOR FEATURES — STAGE 24: "QR स्टँड" (requested 2026-12-15)

**Status: DEPLOYED to production 2026-12-15 (release `131904c`).** On production with Lite on: health shows the release, the stand and its print page send visitors to sign in, e2e stage 24 5/5 with stages 2 + 4 12/12; no runtime errors; no test data left (checked with SQL, no real shop touched). From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P1, feature 3 "एकत्र QR stand"; ₹0 running cost), the owner's choice "A and B" after stage 23 (A = this stand, B = the festival poster library, next). A new ready tool "QR स्टँड" (`/dashboard/ready/stand`, Lite and Pro, every plan) puts the shop's UPI payment QR, Google review QR and "ऑफरसाठी जोडा" QR on one A4 sheet for the counter — only those whose detail is saved (the page links to save the rest), chips "कोणते QR हवेत?" (at least one stays), shared or downloaded as a PNG (1240 × 1754) or printed from "A4 वर छापा" (`/print?show=…`). Drawn only in the owner's browser from pure code (`buildQrStand()`, `layoutQrStand()`): cards share the page by QR size so the dense WhatsApp join QR prints with squares of at least 0.6 mm, the UPI ID stays on one line and every word stays inside its card. The review card asks everyone the same way (Google's rule, stage 23). No migration, no server write, nothing stored, no AI, no credits. CLAUDE.md rule added. Checks (2026-12-15): lint, typecheck, unit 905/905 (new 14), build pass; e2e on a local server stage 24 Pro 5/5 and Lite 5/5, regression Pro stages 2 + 4 12/12, Lite stages 2 + 3 + 4 19/19; A4 pictures checked (mr, two and three QR codes). Words: [docs/COMPETITOR_FEATURES_STAGE_24_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_24_MARATHI.md) (19 new). Details: [docs/COMPETITOR_FEATURES_STAGE_24.md](docs/COMPETITOR_FEATURES_STAGE_24.md).

---

## COMPETITOR FEATURES — STAGE 23: "GOOGLE REVIEW मागा, एका टॅपने" (requested 2026-12-15)

**Status: DEPLOYED to production 2026-12-15 (release `7482037`).** On production with Lite on: health shows the release, the review and customers pages send visitors to sign in, e2e stage 23 4/4 with stages 20 + 21 10/10; no runtime errors; no test data left (checked with SQL, no real shop touched). From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P1, features 12 and 38; ₹0 running cost), on the owner's standing "dont ask me do on your own". "ग्राहकांना review मागा" (`/dashboard/ready/review`, Lite and Pro, every plan) now sends the saved Google review link one tap at a time from the owner's own WhatsApp (`wa.me`): **"आत्ता आलेल्या ग्राहकाला पाठवा"** — type the customer's mobile number at the counter, tap "या नंबरवर पाठवा" (Indian mobiles only, `reviewSendLink()`; the number is cleared after the tap and never stored or sent to the server); **"माझ्या ग्राहकांना पाठवा"** — the customers in "माझे ग्राहक" who still want messages, one at a time with group chips and "झाले" ticks kept on the phone (`ds-review-sent`, removed on Log out). "माझे ग्राहक" has a new "Google review मागा" card. **Google's rule** (contribution policy: no selectively asking happy customers, no incentives): the old words "समाधानी ग्राहकांना पाठवा" / "आमची सेवा आवडली असेल तर" (and en/hi, and the nearby-shops tip) are replaced by neutral words, and the page says "सगळ्या ग्राहकांना सारखंच विचारा…". No migration, no server write, no AI, no credits, no Google API. CLAUDE.md rule added. Checks (2026-12-15): lint, typecheck, unit 891/891 (new 11), build pass; e2e on a local server stage 23 Pro 4/4 and Lite 4/4, regression Pro stages 2 + 8 + 10 + 20 17/17 (1 skipped: needs Google off), Lite stages 2 + 20 + 3 + 21 + 22 30/30; phone check (Pixel 5, mr): no sideways scrolling. Words: [docs/COMPETITOR_FEATURES_STAGE_23_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_23_MARATHI.md) (11 new, 4 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_23.md](docs/COMPETITOR_FEATURES_STAGE_23.md).

---

## SYNQORA'S SIDE OF THE STUDY API — PLAN STEP 2 (requested 2026-12-15)

**Status: BUILT, CHECKED AND MERGED into Synqora's `main` (`a444168`, on the owner's choice "Synqora शाखा main मध्ये merge"; Synqora's CI test and docker build passed). Not deployed yet. No DukaanSathi code changed.** Owner's choice "synqora phase gheuya" after the V3 check: step 2 of `docs/SYNQORA_INTEGRATION_PLAN.md`, the other half of stage 19, following the contract `docs/SYNQORA_STUDY_API.md`.
- **What Synqora now has** (`src/api/`, served by `synqora serve`): signed `POST /api/study` (only the business details, strict list: any other field such as a phone number is refused; answers `202`, at most 20 waiting, one studied at a time) and `POST /api/forget` (deletes everything for the request at once). The study (Discovery + pincode + Market Research, written in the shop's language with Claude) goes back signed only to `SYNQORA_DUKAANSATHI_CALLBACK_URL`; a 5xx or network failure is tried again within the 2 hours DukaanSathi waits, a 4xx is final. The shop's details are deleted as soon as the study is written and the study as soon as DukaanSathi has it; only the request number stays 30 days. Nothing about the shop or the study is logged. Off (404) unless `SYNQORA_SHARED_SECRET` (32+ characters) and the callback address are set; without Claude every request is refused (`503`), so DukaanSathi gives the month back and no fake study is made (`SYNQORA_STUDY_OFFLINE=on` allows the playbook estimate for tests only). Synqora's privacy policy, README, `render.yaml` and the Marathi deploy guide say so.
- **Checks:** Synqora `tsc` clean, tests 124/124 (15 new). End to end on this machine, the real Synqora (playbook mode) with the real DukaanSathi app (`SYNQORA_PROVIDER=http`, test secret) and the e2e test shop: tap → study shown in about 4.5 s → removed → Synqora deleted the request; Synqora without Claude refused and DukaanSathi showed "Synqora is not answering right now" with nothing counted. Test data cleaned (0 test shops, 0 studies).
- **Left for the owner:** deploy Synqora (Railway/Render, `docs/deploy-railway-mr.md` in Synqora) with `SYNQORA_API_KEY`, `SYNQORA_MAX_SPEND_INR`, `SYNQORA_SHARED_SECRET` and `SYNQORA_DUKAANSATHI_CALLBACK_URL=https://dukaansathi.co.in/api/synqora/callback`; then set the same secret and `SYNQORA_URL` in Vercel; decide the price (plan section 6). Until then the DukaanSathi page keeps showing "लवकरच".

---

## FULL CHECK OF THE WHOLE APP — V3 (2026-12-15)

**Status: DONE — every built feature checked again after stages 20–22; no app bug found, no code changed.** Owner's choice "पूर्ण app ची पुन्हा तपासणी" after stage 22.
- **Code checks:** `npm audit` 0 (production and development), lint, typecheck, unit 880/880 (53 files), build pass.
- **Database:** all 59 migrations apply cleanly to a fresh local database; `npm run test:db` on it: 37 files, **795/795**. Production: 42 `public` tables, every one with row-level security; every definer function sets `search_path`; no `true` policies; visitors can write nothing; nobody holds TRUNCATE/TRIGGER/REFERENCES; latest migration `20261215073507`; the five cron jobs had no failed run in 7 days (10,284 runs) nor in the last 24 hours; no test webhook key in the Vault. Security advisors: only the known kinds (internal tables with no policies; definer functions stopped by the server secret, Razorpay's signature, the owner check or the approved snapshot).
- **e2e on a local Pro server with the test providers:** 134 passed (every suite; 19 skipped — each needs another setting: Premium, the billing test webhook key that is kept out of production on purpose, `PHONE_LOGIN=on`, a fixed festival date, Google off, Synqora off, Lite on, or a prepared published website) + Premium suites with a temporary Premium subscription for the test shop only: publishing 10/10, Autopilot 3/3, AI video 2/2, reel video 3/3.
- **e2e on a local Lite server (Facebook approval pending):** 85 passed (Lite profile, setup journey, Meta pending, hardening, stages 1–22) + the festival offer journey with a fixed date (2/2). `foundation.spec.ts` checks the old onboarding and is meant for `LITE_MODE` unset (README); it passed on the Pro server.
- **e2e on production** (Lite on, no Google key; no AI, no payment, no email): hardening + stages 1–5, 8, 15, 16, 19, 20, 21, 22 — 52 passed, 12 skipped (they need a local test server). Health `5bb4bbf`.
- **Production logs (24 h):** nothing new since the V2 check — the two "Gemini unavailable (503, high demand)" errors of 2026-12-14 (credits given back) and the `web-push` `url.parse()` warning on the hourly reminder. Test data removed (checked with SQL: no e2e shops, customers, offerings, subscriptions, phones, studies or files left; no real shop touched).
- **Left for the owner (their accounts):** unchanged — `GOOGLE_PLACES_API_KEY`, `RESEND_API_KEY`, UptimeRobot, Meta App Review, Search Console sitemap, one real ₹1,049 payment test, SMS + DLT for mobile sign-in, Google Business Profile API approval, a domain registrar, and Synqora's side of the study.

---

## COMPETITOR FEATURES — STAGE 22: "ग्राहक यादी CSV" (requested 2026-12-15)

**Status: DEPLOYED to production 2026-12-15 (release `2f30452`).** On production with Lite on: health shows the release, `/dashboard/customers/file` and its download send visitors to sign in, e2e stage 22 6/6 and stage 21 6/6; no runtime errors; no test data left (checked with SQL, no real shop touched). Owner's choice "ग्राहक यादी CSV (शिफारस)" after stage 21; decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. "माझे ग्राहक" → "Excel / CSV फाइल" (`/dashboard/customers/file`, Lite and Pro, every plan): "यादी डाउनलोड करा (CSV)" gives every customer (name, number, group, birthday, "मेसेज हवेत?", how they agreed, day added) in the owner's language, made on request for the signed-in owner only and never kept; "फाइलमधून ग्राहक जोडा" reads a CSV from Excel, Google Sheets or the download only on the phone, shows what was left out and why (no proper number with row numbers, repeated, already in the list, marked "नाही", too long a group, unreadable birthday, past 500), lets the owner take anyone out, and saves the rest after "त्यांनी संमती कशी दिली?" and one consent tick, 50 at a time through the server. Customers already in the list never change; "said no" customers are never added; groups and birthdays follow stages 21 and 4. No migration (reuses `whatsapp_contacts` and its checks); no AI, no credits. CLAUDE.md rule added. Checks (2026-12-15): lint, typecheck, unit 880/880 (new 37), build pass; e2e on a local server stage 22 Pro 6/6 and Lite 6/6, regression stages 21 + 3 + 4 Pro 18/18 and stage 21 Lite 6/6; phone check 360 px mr/hi/en: no sideways scrolling. Words: [docs/COMPETITOR_FEATURES_STAGE_22_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_22_MARATHI.md) (48 new). Details: [docs/COMPETITOR_FEATURES_STAGE_22.md](docs/COMPETITOR_FEATURES_STAGE_22.md).

---

## COMPETITOR FEATURES — STAGE 21: "ग्राहकांचे गट" (requested 2026-12-15)

**Status: DEPLOYED to production 2026-12-15 (release `0615a4a`).** On production with Lite on: health shows the release, `/dashboard/customers` sends visitors to sign in, e2e stage 21 6/6 and stage 20 4/4, stages 3 + 4 12/12 (one stage 3 website test passed on its own rerun after one slow first try); no runtime errors; no test data left (checked with SQL, no real shop touched). Owner's choice "ग्राहकांचे गट (शिफारस)" after stage 20; decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. On "माझे ग्राहक" (Lite and Pro, every plan) each customer can be in one group of the owner's own words ("गट": one tap on a group the shop has, a ready one — "नेहमीचे ग्राहक", "घाऊक", "शेतकरी" — or "गट नाही", or typed), when adding, picking from the phone (new customers only) or changing a customer. Chips show one group at a time ("सगळे (4)", "शेतकरी (2)", "गट नाही (1)"), each customer shows its group, and a shown group gets "शेतकरी गटाला ऑफर पाठवा (2)" plus rename (joining another group when the name exists) and remove (customers stay). The offer, festival offer and WhatsApp item list send lists get "कोणाला पाठवायचं?" chips. Sending stays one customer at a time from the owner's WhatsApp with the stop line; the group name is never sent; no AI, no credits. Database: migrations `20261215070523_customer_groups` (column `whatsapp_contacts.customer_group`, tidy 1–30 letters check, partial index) and `20261215073507_customer_groups_statement_check` (at most 20 groups per shop, checked once per statement after it — the self-review found that a row-by-row check refused renaming a group of several customers at 20 groups), both applied to production; pgTAP 21/21 on production (rolled back); advisors: nothing new. CLAUDE.md rule added. Checks (2026-12-15): lint, typecheck, unit 843/843 (new 18), build pass; e2e on a local server stage 21 Pro 6/6 (again after the fix, with a rename at 20 groups) and Lite 6/6; stages 3, 4, 5, 20 Pro 17 passed (+2 skipped by date), Lite 17 passed (+2 skipped); phone check 360 px mr/hi/en: no sideways scrolling. Words: [docs/COMPETITOR_FEATURES_STAGE_21_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_21_MARATHI.md) (27 new, 1 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_21.md](docs/COMPETITOR_FEATURES_STAGE_21.md).

---

## COMPETITOR FEATURES — STAGE 20: "WHATSAPP वस्तूंची यादी" (requested 2026-12-15)

**Status: DEPLOYED to production 2026-12-15 (release `46633bf`).** Owner's choice "WhatsApp वस्तूंची यादी (शिफारस)" after the full check; decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. New ready tool "WhatsApp वस्तूंची यादी" (`/dashboard/ready/list`, Lite and Pro, every plan; right after "दरपत्रक"): one numbered WhatsApp message of the shop's own products and services with the owner's own price words (products first, then services, numbered across both; an item without a price shows only its name), the shop name, the heading ("आजचे भाव" with today's date, "दरपत्रक" or "सेवा आणि दर"), an optional order line ("ऑर्डरसाठी वस्तूचा नंबर आणि किती हवं ते लिहून पाठवा (उदा. 2 - 3)."), the open website and the phone/town; in the shop's post language; within 3,500 characters (the page says how many items did not fit). Shared or copied from the owner's phone, or sent to customers who agreed one at a time from the owner's own WhatsApp with the stop line. No database change, no server write, no AI, no credits; CLAUDE.md rule added. Checks (2026-12-15): lint, typecheck, unit 825/825 (new 16), build pass; e2e on a local server Pro 11/11 and Lite 11/11 (stage 20 + stage 2), stages 3, 4, 15 on Lite 15 passed (+1 skipped); phone check 360 px mr/hi/en: no sideways scrolling. Words: [docs/COMPETITOR_FEATURES_STAGE_20_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_20_MARATHI.md) (22 new). Details: [docs/COMPETITOR_FEATURES_STAGE_20.md](docs/COMPETITOR_FEATURES_STAGE_20.md).
Production after the deploy: health `46633bf`; `/dashboard/ready/list` asks for sign-in; stage 20 + stage 2 e2e on production with Lite on 11/11 passed; no new runtime errors (only the known `url.parse()` warning from `web-push`); no test data left (checked with SQL).

---

## FULL CHECK OF THE WHOLE APP (2026-12-15)

**Status: DONE — every built feature checked again after stages 9–19; no app bug found; three old database tests brought up to date.** Owner's choice "पूर्ण app ची पुन्हा तपासणी" after stage 19.
- **Code checks:** `npm audit` 0 (production and development), lint, typecheck, unit 810/810, build pass.
- **Database:** every migration applies cleanly to a fresh local database; `npm run test:db` on it: 36 files, **774/774** after three stale expectations were fixed (commit `1ee4a23`, tests only — the production values were already right: Premium direct posters 120 a month, `business-media` bucket 50 MB since reel videos, and the Razorpay secret the "signed with another secret" check needs is now created on a fresh database). Production: every `public` table has row-level security, every definer function sets `search_path`, no `true` policies, visitors can write nothing, nobody holds TRUNCATE/TRIGGER/REFERENCES; the five cron jobs (`autopilot-generator`, `daily-post-reminder`, `publishing-runner`, `reminders-daily`, `weekly-summary`) had no failed run in 7 days; no test webhook key in the Vault. Security advisors: only the known kinds (internal tables with no policies; definer functions stopped by the server secret, Razorpay's signature, the owner check or the approved snapshot).
- **e2e on a local Pro server with the test providers:** 118 passed (every suite) + Premium suites with a temporary Premium subscription: publishing 10/10, Autopilot 3/3, AI video 2/2, reel video 3/3. One run was cut by a network drop from the test machine to Supabase ("fetch failed"; the owner saw the friendly error page) and passed when run again. Billing webhooks need the test webhook key, which is kept out of production on purpose (unchanged since the Stage E paid tests).
- **e2e on a local Lite server (Facebook approval pending):** 65 passed + the festival offer journey with a fixed date (2/2).
- **e2e on production** (Lite on, no Google key; no AI, no payment, no email): hardening + stages 1–5, 8, 15, 16, 19 — 36 passed, 12 skipped (they need a local test server).
- **Production logs (24 h):** two "Gemini unavailable (503, high demand)" errors on Create on 2026-12-14 — Google's model was busy; the owner got the "try again later" message, both credits were given back (usage ledger: 2 released) and the next try made the post (1 committed). A Node warning about `url.parse()` comes from the `web-push` package on the hourly reminder (a warning, not an error). Test data removed (checked with SQL: no e2e shops, contacts, phones, studies, files or test subscriptions left; no real shop touched).
- **Left for the owner (their accounts):** unchanged from the 2026-12-13 check — `GOOGLE_PLACES_API_KEY`, `RESEND_API_KEY`, UptimeRobot, Meta App Review, Search Console sitemap, one real ₹1,049 payment test, SMS + DLT for mobile sign-in, Google Business Profile API approval, a domain registrar — plus Synqora's side of the study (stage 19).

---

## COMPETITOR FEATURES — STAGE 19: "SYNQORA अभ्यास", DUKAANSATHI'S SIDE (requested 2026-12-14)

**Status: DEPLOYED to production 2026-12-14 (release `a3f2e14`); "लवकरच" until Synqora is live.** Owner's choice "Synqora अभ्यास — DukaanSathi बाजू" (picked with "आठवड्याचा हिशोब (शिफारस)"); option A of [docs/SYNQORA_INTEGRATION_PLAN.md](docs/SYNQORA_INTEGRATION_PLAN.md); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. New page "माझ्या व्यवसायाचा अभ्यास" (`/dashboard/study`, Lite and Pro, every plan; from My Dukaan). While `SYNQORA_URL` and `SYNQORA_SHARED_SECRET` are not both set (production today) it says "लवकरच" and sends nothing. When Synqora is live: a consent screen lists exactly what is sent (only the shop's business details: name, description, pincode, district, village/taluka, offerings, customers line, language; never phone, email, WhatsApp, UPI ID, customers, owner's name or location), the owner picks how the shop sells and ticks consent, the server sends a signed request (HMAC, 5-minute window) through `services/synqora/`, Synqora calls back signed to `/api/synqora/callback`, and the study is shown read-only with an AI note; the owner can remove it. One study per shop per India-time month (database rule; failed or lost requests not counted; no answer within 2 hours = given up). No credits. Checks (2026-12-14): lint, typecheck, unit 810/810 (new 29), build pass; pgTAP 30/30 on the production database, migration `20261214143034_synqora_studies` applied, security advisor only the expected warning for the secret-gated `synqora_study_finish()`; e2e Pro 4 passed (+1 off-state) with a test Synqora on a local server, Lite off-state passed; phone check 360 px mr/hi/en: no sideways scrolling. Words: [docs/COMPETITOR_FEATURES_STAGE_19_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_19_MARATHI.md) (73 new). Details: [docs/COMPETITOR_FEATURES_STAGE_19.md](docs/COMPETITOR_FEATURES_STAGE_19.md). Contract for the Synqora repository: [docs/SYNQORA_STUDY_API.md](docs/SYNQORA_STUDY_API.md). Left: build Synqora's `/api/study`, `/api/forget` and the callback, deploy Synqora on https, set the two settings on Vercel, and the owner decides the price.
Production after the deploy: health `a3f2e14`; `/dashboard/study` asks for sign-in; the callback answers 404 (off); the privacy text is live; stage 19 e2e on production with Lite on: the "Coming soon" test passed (+4 that need the local test Synqora); no runtime errors; no test data left (checked with SQL).

---

## COMPETITOR FEATURES — STAGE 18: LAST WEEK'S SUMMARY EVERY MONDAY (requested 2026-12-14)

**Status: DEPLOYED to production 2026-12-14 (release `1dc2475`).** Owner's choice "आठवड्याचा हिशोब (शिफारस)" (picked with "Synqora अभ्यास — DukaanSathi बाजू", which comes next); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. Every Monday at 09:23 India time owners with phone notifications on get one notification "मागच्या आठवड्याचा हिशोब" with last week's real numbers (वेबसाइट पाहणारे only with a public website, नवीन पोस्ट, टाकलेल्या पोस्ट only when some, नवीन ग्राहक; a quiet week says so honestly); it opens the new page `/dashboard/week` (Lite and Pro, every plan; from My Dukaan and Settings) with the same numbers. On by default, Settings → "दर सोमवारी आठवड्याचा हिशोब" सुरू / बंद. Numbers only from `week_summary()` (security invoker: owners count only their own shop); sending only through `weekly_summary_due()` (server secret), claimed once per shop and week in `reminder_deliveries` (kind `weekly_summary`) with the daily post reminder's sender, now shared (`sendClaimedPush()`); pg_cron `weekly-summary` runs only when some owner can get it. No AI, no credits, no email or WhatsApp. Privacy summary and page updated (date 2026-12-14); CLAUDE.md rule added. Checks (2026-12-14): lint, typecheck, unit 781/781 (new 15), build pass; pgTAP 26/26 on the production database, migration `20261214095158_weekly_summary` applied, security advisor only the expected warning for the secret-gated `weekly_summary_due()` (like `daily_post_due()`); e2e Pro 4/4 and Lite 4/4 on a local server with the test clock, plus the daily post reminder (stage 9) 3/3 on both; phone check 360 px mr/hi/en: no sideways scrolling. Words: [docs/COMPETITOR_FEATURES_STAGE_18_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_18_MARATHI.md) (22 new, 1 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_18.md](docs/COMPETITOR_FEATURES_STAGE_18.md).
Production after the deploy: health `1dc2475`; the Monday run answers 401 without the server secret; `/dashboard/week` asks for sign-in; the privacy text is live; stage 18 e2e on production with Lite on 3 passed (+1 that needs the local test clock); no runtime errors; test data removed (checked with SQL). The first real summaries go out on Monday 2026-12-21 at 09:23 India time.

---

## SYNQORA INTEGRATION — PLAN ONLY (requested 2026-12-14)

**Status: PLAN WRITTEN 2026-12-14; step 1 ("Synqora अभ्यास", DukaanSathi's side) built in stage 19.** Owner's choice "Synqora integration" with "आधी फक्त योजना लिहा" (third of the three chosen on 2026-12-14). Whether Synqora is online could not be proven: its repository has a Dockerfile, a Render blueprint, a Railway guide and CI for the image, but no live address (the owner checks Railway/Render). Recommended first step: "Synqora अभ्यास" — the market study from the DukaanSathi profile, with consent, only business details sent (never phones, customers or UPI), signed server-to-server calls behind `services/synqora/`, the result saved for the owner only; then Synqora ideas as DukaanSathi drafts the owner approves; WhatsApp only after Synqora's number is approved. Plan, costs and open decisions: [docs/SYNQORA_INTEGRATION_PLAN.md](docs/SYNQORA_INTEGRATION_PLAN.md).

---

## COMPETITOR FEATURES — STAGE 16: HOW MANY PEOPLE SAW THE SHOP'S WEBSITE (requested 2026-12-14)

**Status: DEPLOYED to production 2026-12-14 (release `70ceefb`).** Owner's choice "Website ला किती लोक आले" (second of the three chosen on 2026-12-14; the Synqora plan next); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. A card "तुमची वेबसाइट किती लोकांनी पाहिली" on My Dukaan (Pro and Lite) and the website setup step shows today, the last 7 days and this month ("{date} पासून मोजत आहोत." while counting is new), with "open the website" and "WhatsApp वर पाठवा" (the owner's own WhatsApp; the owner picks who gets it); a closed website says so. Counting: the published website's page sends one empty `POST /visit` per phone per India-time day (the phone's own storage remembers the day); `proxy.ts` sends it to `/api/site-visit/<slug>`, which skips bots and link previews and calls `website_count_visit()` (PUBLISHED and inside the paid year only, at most 5,000 a day per shop; always answers 204). The owner's phone is never counted after opening the website from the app (`?from=owner`, removed from the address bar). One number per shop per day in `shop_website_visits` (owners read only their own; days older than 400 removed); nothing about the visitor is stored or logged; privacy policy paragraph added; CLAUDE.md rule added. Checks (2026-12-14): lint, typecheck, unit 766/766 (new 19), build pass; pgTAP 24/24 on the production database, migration `20261214085020_website_visits` applied, security advisor only the expected warning (anyone may call the counting function, like `public_shop_website()`); e2e Pro 2/2 and Lite 2/2 on a local server (draft counts nothing; with a prepared published website: first phone +1, reload not counted, owner's phone not counted, second phone +1, card numbers and buttons); phone check 360 px mr/hi/en: no sideways scrolling. Words: [docs/COMPETITOR_FEATURES_STAGE_16_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_16_MARATHI.md) (10 new). Details: [docs/COMPETITOR_FEATURES_STAGE_16.md](docs/COMPETITOR_FEATURES_STAGE_16.md).
Production after the deploy: health `70ceefb`; the counting route answers 204; on a prepared test website one browser visit was counted and a curl and a WhatsApp-preview request were not; the owner card shows on My Dukaan (Lite on) with the owner link, no sideways scrolling; stage 16 e2e on production 1 passed (+1 that needs the shop address, checked locally); privacy paragraph live; no runtime errors; test data removed (checked with SQL).

---

## COMPETITOR FEATURES — STAGE 15: KEEP WHAT THE OWNER WROTE WHEN THE NET DROPS (requested 2026-12-14)

**Status: DEPLOYED to production 2026-12-14 (release `dfe525a`).** Owner's choice "Net गेलं तरी लिहिलेलं जपणं (शिफारस)" (first of the three chosen on 2026-12-14; "Website ला किती लोक आले" and the Synqora plan next); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. Create's writing box and the profile description (local storage) and the review reply box (session storage: the open tab only) keep their words on the phone while the owner types, per shop (`useDraft()`, `lib/drafts/`), come back after a reload with "मागच्या वेळी … परत आणलं" and "काढून टाका", and are removed after a successful send; Log out removes them and the customer pages' offer words and ticks (`clearDrafts()`). A "नेट नाही" bar shows in the dashboard and profile while offline ("नेट परत आलं" when it returns); with no net "बनवा", "उत्तर लिहा", "लिहायला मदत करा" and every profile "पुढे" send nothing (no credit) and say so instead of throwing to the error page (`trySend()`, `lib/net/online.ts`), and the error page says "no internet" when offline. Nothing new goes to the server; nothing is sent by itself when the net returns. Privacy policy paragraph added; CLAUDE.md rule added. Checks (2026-12-14): lint, typecheck, unit (new 14), build pass; e2e with Playwright's offline switch (nothing sent): stage 15 Pro 3 passed (+1 Lite only), Lite 4 passed; regression Pro stages 10, 14, experience, ai, content 26 passed, Lite stages 10, 14, 15 and the profile journey 13 passed; phone check 360 px mr/hi/en: no sideways scrolling. Words: [docs/COMPETITOR_FEATURES_STAGE_15_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_15_MARATHI.md) (7 new). Details: [docs/COMPETITOR_FEATURES_STAGE_15.md](docs/COMPETITOR_FEATURES_STAGE_15.md).
Production after the deploy: health `dfe525a`, stage 15 e2e on production with Lite on 3 passed (+1 Pro only skipped; nothing sent), no runtime errors, test data removed (checked with SQL).

---

## REEL BACKGROUND MUSIC (requested 2026-12-14)

**Status: DEPLOYED to production 2026-12-14 (release `4d2aa03`, PR #5 merged by the owner).** Owner's request (Marathi, 2026-12-14): in the reel maker, add background music under the voiceover; the songs must be on the phone (downloaded, not streamed), with no AI tool and no per-use charge; premium quality only. Music sites could not be reached from the build environment, and any bundled track needs a licence that lets DukaanSathi ship it inside a paid app, so twelve original tracks were composed for DukaanSathi in code (`scripts/music/`: synthesized instruments, original melodies; no recordings or samples from anyone else; licence in `public/music/LICENSE.md`). Four moods (festive/Indian, energetic, modern, calm), 63–67 s each (longer than the longest reel), MP3 128 kbps stereo, about 1 MB each, 12.5 MB together. In the reel maker, a folded card "पार्श्वसंगीत" under the scenes next to the voice fold (`MusicPanel bare`, status line `MusicFoldStatus`): pick a track or "no music", play each one, keep one or all on the phone (Cache Storage, `lib/media/music-library.ts`; works without internet after that), set the music level, lower it while the voice speaks (on by default), and "listen with the voice" plays the exact mix the video will get. The choice is kept per reel on the phone only (`lib/media/music-choice.ts`, no database change). When the video is made, `mixReelAudio()` (`lib/media/music-mix.ts`) mixes the music under the voice: fade in and out, ducking under speech, cross-faded repeat if a reel is ever longer than the track, soft peak limit; stereo AAC when the phone can encode it, else the same mix in mono. Without music the voice is encoded exactly as before. No credits, no server calls. Details: [docs/REEL_MUSIC.md](docs/REEL_MUSIC.md).

---

## COMPETITOR FEATURES — STAGE 14: READ THE GOOGLE REVIEW ALOUD (requested 2026-12-14)

**Status: DEPLOYED to production 2026-12-14 (release `7b2b71c`).** Owner's choice "Review reply ला बोलून review टाकणं" (last of the three chosen on 2026-12-14); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. On "Google review ला उत्तर" (Lite and Pro) the same microphone as Create sits under the review box: the owner reads the customer's review aloud and the phone's own speech typing writes it into the box, after anything already there (the box's limit still applies); "वाचायची भाषा" मराठी / हिंदी / English (the app's language at first) is only what the phone listens for — the reply's language stays its own choice. Shown only on phones that can do speech typing (`useSpeechSupported()`); pasting works everywhere as before. No recording, no new service, no credit: only the box's text goes to the server, on "उत्तर लिहा" (one AI post, as before); the review and reply are still never stored. CLAUDE.md's review-reply rule says the review may be read aloud. Checks (2026-12-14): lint, typecheck, unit 724/724 (new 5), build pass; e2e on a local server with a fake speech recogniser (no real voice) and `AI_PROVIDER=mock`: stages 14 and 10 6/6 in Pro, stages 14, 10 and 13 9/9 in Lite; Create's microphone (experience) passes; phone check 360 px mr/hi/en: no sideways scrolling, microphone 48 px, the three language buttons on one row, 44 px high. Words: [docs/COMPETITOR_FEATURES_STAGE_14_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_14_MARATHI.md) (2 new). Details: [docs/COMPETITOR_FEATURES_STAGE_14.md](docs/COMPETITOR_FEATURES_STAGE_14.md).
Production after the deploy: health `7b2b71c`, `/dashboard/review-reply` asks for sign-in (307), no runtime errors, test data removed (checked with SQL).

---

## COMPETITOR FEATURES — STAGE 13: APP SPEED ON CHEAP PHONES AND SLOW INTERNET (requested 2026-12-14)

**Status: DEPLOYED to production 2026-12-14 (release `afd621c`).** Owner's choice "App चा वेग: स्वस्त Android + कमी net" (second of the three chosen on 2026-12-14; "Review reply ला बोलून review टाकणं" next); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. Measured first (local production build, Chrome network and 4× CPU slow-down, a Marathi test shop): every page downloaded all three languages in one 703 KB script, every page's HTML carried the whole Marathi dictionary again, the form checker (zod) was on every page, and 323 KB of fonts loaded on the first visit. Now the browser downloads only the owner's language as one cached file (`I18nProvider`; layouts pass only the language; Marathi and Hindi complete, unit test), no browser code imports a dictionary (`lib/i18n/translate.ts`), zod only on pages with forms (`lib/validation/messages.ts`), and on slow internet (2G/3G, Data Saver) the first visit uses the phone's own fonts while the brand fonts download at idle for the next visit (`lib/fonts.ts`, `FontWarmup`; never switched while reading). The error page now shows in the owner's language. No rule, action, credit, data or word change (CLAUDE.md i18n rule updated, fonts rule added). Results, slow 3G first visit (page ready): sign-in 13.0 → 5.8 s, Home 18.1 → 8.4 s, Create 18.9 → 9.3 s, Poster 18.2 → 7.9 s, My Dukaan 17.5 → 8.0 s; daily use e.g. Create 3.3 → 1.8 s, Publish 2.9 → 1.4 s; page HTML 67–80 → 7–24 KB, Home scripts 371 → 241 KB. Checks (2026-12-14): lint, typecheck, unit 719/719 (new 8), build pass; e2e on a local server with the test providers, Pro: stage 13 3/3 and every other suite (72 passed, 22 skipped Premium/phone-login); Lite with Meta pending: lite, setup-meta-pending, stages 1–5, 13 and hardening (38 passed, 3 skipped). Words: [docs/COMPETITOR_FEATURES_STAGE_13_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_13_MARATHI.md) (0 new). Details: [docs/COMPETITOR_FEATURES_STAGE_13.md](docs/COMPETITOR_FEATURES_STAGE_13.md).
Production after the deploy: health `afd621c`, the dashboard asks for sign-in (307), the sign-in page carries the font script, no runtime errors, test data removed (checked with SQL). Same speed test on production (Lite on) before → after, slow 3G first visit, page ready: sign-in 13.5 → 6.1 s, Home 17.9 → 8.0 s, Ready pictures 16.9 → 7.7 s, Customers 18.1 → 9.2 s, My Dukaan 17.1 → 8.1 s (main content shown: Home 6.7 → 1.8 s, My Dukaan 7.2 → 2.0 s); daily use: Home 3.0 → 1.5 s, Ready pictures 2.2 → 1.0 s, My Dukaan 2.2 → 1.1 s; page HTML 53–75 → 6–13 KB; fonts on the first slow visit 323 → 0 KB. Normal phone internet: sign-in 6.3 → 3.4 s, other first visits about 5 → 4.5 s.

---

## COMPETITOR FEATURES — STAGE 12: SIMPLER POSTER AND PUBLISH SCREENS (requested 2026-12-14)

**Status: DEPLOYED to production 2026-12-14 (release `b5aebba`).** Owner's choice "Poster आणि Publish screens सोपे (शिफारस)" (first of the three chosen on 2026-12-14; "App चा वेग" and "Review reply ला बोलून review टाकणं" next); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. Same rule as Create, reel and carousel: one main button, the rest folded with a one-line status. Poster: "Save poster" is the one large button right under the preview; picture and poster words stay open; design, size and brand colours are one fold (status "Special Offer · 4:5", drawn only when first opened), and "Design with AI" is a fold of its own ("Optional · …"). Publish: one column — accounts, WhatsApp, the preview (side by side and swiped when more than one account), then the post text and the picture as folds with a status line (the text fold shows the first words; each opens by itself when a check finds a problem in it), the time, and "Publish" as the one large button. `FoldCard` gained `lazy`. No rule, action, credit or data change. Checks (2026-12-14): lint, typecheck, unit 711/711 (new 5), build pass; e2e on a local server with the test providers: media, direct poster, experience, publishing 17 passed (+10 Premium-only skipped), publishing 10/10 on a temporary Premium subscription, carousel, reel-video, analytics, content 19 passed (+2 skipped), ai-video 2/2 on a temporary Premium subscription; the billing paid-checkout test needs the temporary Vault webhook secret (not on this machine; billing unchanged). Phone heights at 360 px: poster 2761 → 1551 px, publish 2249 → 1929 px, no sideways scrolling in mr/hi/en. Words: [docs/COMPETITOR_FEATURES_STAGE_12_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_12_MARATHI.md) (7 new). Details: [docs/COMPETITOR_FEATURES_STAGE_12.md](docs/COMPETITOR_FEATURES_STAGE_12.md).
Production after the deploy: health `b5aebba`, the posts pages ask for sign-in (307), no runtime errors, test data and the temporary Premium subscriptions removed (checked with SQL).

---

## COMPETITOR FEATURES — STAGE 11: SIMPLER REEL AND CAROUSEL SCREENS (requested 2026-12-13)

**Status: DEPLOYED to production 2026-12-13 (release `dab3328`).** Owner's choice "Reel आणि carousel screens सोपे" (the last of the three chosen on 2026-12-13); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. Same rule as Create: one main button near the top, the rest folded. Reel: under the preview there is one main button — "Save storyboard" while there are unsaved changes, then "Make video", then "Publish as Reel / Short" once a video exists (make again and download under it); voiceover and AI video are folded below the scenes with a one-line status ("Optional · …", "Voice added · Ritu"; the AI video fold opens by itself while a part is being made); "Fit times" and "Rebuild from script" moved into "More options". Carousel: "Save carousel" is the one large button; badge and call-to-action are folded per slide (open when filled); design, size and shop details are one fold. New `components/ui/fold-card.tsx`. No rule, action, credit or data change. Checks (2026-12-13): lint, typecheck, unit 706/706 (new 6), build pass; e2e on a local server with the test providers: media 8/8, reel-video 3/3 (+1 Premium-only skipped), carousel 3/3, ai-video 2/2 on a temporary Premium subscription, stage 10 3/3. Phone heights at 360 px: reel 2817 → 1829 px, carousel 3292 → 2174 px (mr), no sideways scrolling in mr/hi/en. Words: [docs/COMPETITOR_FEATURES_STAGE_11_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_11_MARATHI.md) (6 new, 1 changed, 1 removed). Details: [docs/COMPETITOR_FEATURES_STAGE_11.md](docs/COMPETITOR_FEATURES_STAGE_11.md).
Production after the deploy: health `dab3328`, the storyboard page asks for sign-in (307), no runtime errors, test data and the temporary Premium subscription removed.

---

## COMPETITOR FEATURES — STAGE 10: REPLY TO GOOGLE REVIEWS (requested 2026-12-13)

**Status: DEPLOYED to production 2026-12-13 (release `2b018dd`).** Owner's choice "Google review ला उत्तर" (second of the three chosen; "Reel आणि carousel screens सोपे" next); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. Lite and Pro, every plan: the owner pastes a customer's Google review (stars, name and language optional), AI writes a short, polite reply from the shop's own saved details only (never offers, refunds or promises; sorry + the shop's phone for unhappy reviews), and the owner changes it if they like, copies it and posts it on Google themselves (the app has no Google review API and never pretends to). One AI post credit per reply through `withUsage()` (given back when AI fails); nothing stored or logged. New AI entry point `writeReviewReply()` (CLAUDE.md AI rule updated), used only by `writeReviewReplyAction()`; page `/dashboard/review-reply`, linked from My Dukaan and from "ग्राहकांना review मागा". No database change. Checks (2026-12-13): lint, typecheck, unit 700/700 (new 18), build pass; e2e on a local server with `AI_PROVIDER=mock`: stage 10 3/3 in Pro and 3/3 in Lite; phone check 360 px mr/hi/en: no sideways scrolling, buttons 44 px. Words: [docs/COMPETITOR_FEATURES_STAGE_10_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_10_MARATHI.md) (24 new). Details: [docs/COMPETITOR_FEATURES_STAGE_10.md](docs/COMPETITOR_FEATURES_STAGE_10.md).
Production after the deploy: health `2b018dd`, `/dashboard/review-reply` asks for sign-in (307), no runtime errors, test data removed.

---

## COMPETITOR FEATURES — STAGE 9: DAILY POST REMINDER (requested 2026-12-13)

**Status: DEPLOYED to production 2026-12-13 (release `05becad`).** Owner's choice "रोजची post आठवण (शिफारस)" (with "Google review ला उत्तर" and "Reel आणि carousel screens सोपे" next, in that order); decisions made on the owner's standing "dont ask me do on your own" and written in the stage doc. Off until the owner picks an India-time hour in Settings (8 am, 10 am, 1 pm, 6 pm, 8 pm); a line on Home (Lite and Pro) under today's post offers it until then. Phone notifications only (stage 7 Web Push), once per shop per India-time day, not on a day the shop already published; the notification names the owner's ready post (same rule as Home) or today's idea; a tap opens Home; no AI, no credits. Migration `20261213223421_daily_post_reminder.sql` (column, delivery kind, `daily_post_due()`, hourly `daily-post-reminder` job; **applied to production 2026-12-13**; pgTAP on production, rolled back: 25/25, nothing left). Checks (2026-12-13): lint, typecheck, unit 682/682 (new 10), build pass; e2e on a local server with the test providers: stage 9 3/3 and stage 7 4/4; phone check 360 px mr/hi/en (Home line, Settings card): no sideways scrolling, buttons 44 px. Words: [docs/COMPETITOR_FEATURES_STAGE_9_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_9_MARATHI.md) (18 new, 1 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_9.md](docs/COMPETITOR_FEATURES_STAGE_9.md).
Production after the deploy: health `05becad`, the daily run refuses callers without the server secret (401), no runtime errors, advisors only the known kinds, test data removed.

---

## FULL CHECK OF THE WHOLE APP (2026-12-13)

**Status: DONE — every built feature checked again after stage 8; one database fix and two small fixes made.** Owner's request "keep working and finish all works … after finishing work verify it". All planned stages are built and live (competitor stages 1–5, 7, 8; stage 6 उधारी वही dropped by the owner). What is left needs the owner's own accounts (list below).
- **Database (production):** every `public` table has row-level security; every definer function sets `search_path`; no `true` policies. Found and fixed: three tables still had Supabase's default privileges (`autopilot_settings`, `autopilot_posts`: visitors could have tried to write — row-level security already blocked every row; owners also held TRUNCATE/TRIGGER/REFERENCES, and could add or remove Autopilot posts directly). Migration `20261213155956_narrow_default_table_grants.sql` (**applied to production 2026-12-13**) narrows them to what the screens use: visitors nothing, owners read/change their settings, read and approve/decline posts (posts are added and removed only by the server-secret functions), add/remove posting times. New pgTAP `table_grants.test.sql` guards every table from now on (visitors write nothing and read only plans, products and entitlements; no TRUNCATE/TRIGGER/REFERENCES for anyone): 11/11 on production in a rolled-back transaction. Advisors after the deploy: only the known kinds — internal tables with no policies (server functions only), and definer functions visitors or owners may call: each of the 20 a visitor can call was checked on production (18 stop at `publishing_assert_server(p_secret)`, `billing_process_webhook` checks Razorpay's signature, `public_shop_website` shows only the approved snapshot). Cron jobs (`autopilot-generator`, `publishing-runner`, `reminders-daily`): no failed runs in 7 days.
- **Packages:** `npm audit` — production 0; two development-only tools (cross-spawn, minimatch) updated, now 0.
- **Code checks:** lint, typecheck, unit 672/672, build pass.
- **e2e on a local server with the test providers:** Pro (every feature) more than 80 passed + expected skips (Premium, phone sign-in, Facebook-pending need their own server settings); Premium publishing 10/10; Lite + Facebook pending 5/5; Lite setup journey, stages 1, 3 11 passed + 1 skip. Billing tests need the webhook test secret, which is not on this machine — billing code is unchanged since the Stage E paid tests passed.
- **e2e on production** (Lite on, no Google key; no AI, no payment, no email): hardening + stages 1–5, 7, 8 — all pass after a test fix: with Lite on, a Lite owner opening a post's address meets the "This is in Pro" page before the post is looked up (correct, nothing leaks); `tests/e2e/hardening.spec.ts` now accepts that page when `E2E_LITE=1`. Hardening 8/8 on production and on the local Pro server.
- **Production logs:** release `54fb5c4` deployed (health ok, database ok); public pages answer, dashboard pages send visitors to sign in; no new runtime errors; the only ones in 7 days are the "free month read" lines from 2026-12-11/12, fixed by `f5aa869` and not seen since. Test data removed (checked with SQL: no e2e shops, contacts, phones or test subscriptions left; no real shop touched).
- **Left for the owner (their accounts):** `GOOGLE_PLACES_API_KEY` (nearby comparison; steps in the stage 8 doc), `RESEND_API_KEY` (reminder emails), UptimeRobot ([docs/UPTIMEROBOT.md](docs/UPTIMEROBOT.md)), Meta App Review ([docs/META_APP_REVIEW.md](docs/META_APP_REVIEW.md)), the sitemap in Google Search Console, one real ₹1,049 payment test, SMS provider + DLT for mobile sign-in, the Google Business Profile API approval, a registrar for "own name" domains. Old PR #3 (installable from Chrome) is already in main and can be closed.

---

## COMPETITOR FEATURES — STAGE 8: COMPARING THE SHOP WITH NEARBY SHOPS ON GOOGLE (requested 2026-12-13)

**Status: DONE — DEPLOYED 2026-12-13 (release `442e131`).** Words, migration and deploy approved by the owner ("yes please"). On production with Lite on and no Google key: health shows the release, the stage 8 "लवकरच" e2e passed (the test-provider tests run only locally), `/dashboard/nearby` sends visitors to sign in, no runtime errors, no test data left (checked with SQL; no real shop touched). The comparison starts once the owner adds `GOOGLE_PLACES_API_KEY` (steps in the stage doc). Owner's go-ahead "ho", with their answers: a list with names, Google stars and review counts, the owner's shop marked and "Google Maps" beside it, plus tips to get more reviews ("नावासह यादी"); everyone, Lite and Pro, every plan, no credits; same kind of shops within 2 km, 5 km when fewer than 3 are found; once per India-time month ("महिन्यात एकदाच": Google's rules do not allow keeping the list, so it shows only at that moment and the owner is told so first). The owner finds their shop with a Google search of its saved name and town and taps "हे माझं दुकान"; only the place ID is stored. Google Places API (New) through `services/places/` (plain HTTPS, exact field masks, no retries); off ("लवकरच") until the owner adds `GOOGLE_PLACES_API_KEY`. Limits in the database (`nearby_begin()` / `nearby_release()`, server secret): one comparison a month, 10 shop searches a day; a shop of kind "other" with no specific Google type gets its month back and the look counts as a daily search. Migrations `20261213145208_nearby_comparison.sql` and `20261213145427_nearby_checks_business_owner_index.sql` (the performance advisor asked for an index on the table's shop link) applied to production; pgTAP on production in a rolled-back transaction 28/28, nothing left; advisors: no new warnings beyond the usual secret-gated functions callable by signed-in owners (not visitors). Checks (2026-12-13): lint, typecheck, unit 672/672 (new 22), build pass; e2e stage 8 on a local server with the test provider: Lite 3 passed, Pro 3 passed, without a key ("लवकरच") 1 passed; regression stages 1–5, 7, experience, foundation, analytics 44 passed + 4 expected skips; phone check 360 px mr/hi/en, Lite and Pro: find your shop, shops found, not found, chosen, the list (own shop marked, "Google Maps" untranslated, source line, tips), this month's comparison seen (next on the 1st), My Dukaan row, Google step link, "लवकरच": no sideways scrolling. The per-owner safety limit (5 Google searches in 10 minutes) showed "Too many attempts" when the phone check went past it, as intended. Words: [docs/COMPETITOR_FEATURES_STAGE_8_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_8_MARATHI.md) (38 new). Details and the owner's Google key steps: [docs/COMPETITOR_FEATURES_STAGE_8.md](docs/COMPETITOR_FEATURES_STAGE_8.md).

---

## COMPETITOR FEATURES — STAGE 7: RENEWAL REMINDERS BY EMAIL AND PHONE NOTIFICATION (requested 2026-12-13)

**Status: DONE — DEPLOYED 2026-12-13 (release `f0db7af`).** Words, migration and deploy approved by the owner ("Stage 7 live कर"). On production with Lite on: stage 7 e2e 3 passed + 1 expected skip (the sending run needs the local test clock), stages 1–5 22 passed + 3 expected skips (the trial is Pro only; the fixed-date festival journey runs only locally); the daily run refuses callers without the server secret (401), a broken stop link says so at once, `/sw.js` is served with no-store; no runtime errors; test data removed (checked with SQL, no real shop touched). Emails start once the owner adds `RESEND_API_KEY`. Owner's request "yes email ani whatsapp kinva in app reminder de", with their answers: email + phone notification (WhatsApp later: no approved DukaanSathi number or template yet); website year, free Starter month and the 7-day trial (new, also in the app); the same days as the app (website 30/15/7/1/0, free month 7/3/1, trial 2/0); emails on by default, turned off in Settings or by the link in every email; in-app reminders always stay. Emails go through Resend from `no-reply@dukaansathi.co.in` in the owner's app language (`services/email/`, off until the owner adds `RESEND_API_KEY`); phone notifications are standard Web Push, turned on per phone in Settings (`services/push/`, keys derived from the server secret, only Google/Mozilla/Apple/Microsoft push hosts). A daily job (`reminders-daily`, 09:47 India time) calls `/api/reminders/run`; each reminder is claimed once in `reminder_deliveries`. Migration `20261213130550_reminders.sql` (**applied to production 2026-12-13**; types match; advisors only the known kinds; pgTAP on production, rolled back: 36/36 before and after, nothing left). Checks (2026-12-13): lint, typecheck, unit 649/649 (new 25), build pass; phone check 360 px mr/hi/en (stop page, Settings): no sideways scrolling. After the migration: e2e stage 7 4/4 on a local test server (Pro and Lite on), stage 1 + content + analytics pass; the stop page now says at once when a link is broken (`isStopLink()`); unit 650/650; test data removed (checked with SQL). Words: [docs/COMPETITOR_FEATURES_STAGE_7_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_7_MARATHI.md) (42 new, 1 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_7.md](docs/COMPETITOR_FEATURES_STAGE_7.md).

---

## COMPETITOR FEATURES — STAGE 5: FESTIVAL OFFER, REFUND LINE, LAUNCH DOCS (requested 2026-12-13)

**Status: DONE — DEPLOYED 2026-12-13 (release `35984f8`).** Words and deploy approved by the owner ("ho, shabd manjur, main var deploy kar"). On production with Lite on: stages 3–5 e2e 13 passed + 2 expected skips (the fixed-date festival journey runs only locally), stages 1 + 2 9 passed + 1 expected skip; no runtime errors; test data removed (checked with SQL). Owner's request "lets do remaining work", with their answers (all the recommended options): one-time payments are not refunded once the service has started (full refund for a double charge or when we could not start), UptimeRobot for uptime alerts (owner's account), a Meta App Review pack the owner submits; next, in order: उधारी वही, Email reminders, nearby-shop comparison. **उधारी वही dropped by the owner on 2026-12-13** ("udhari vahi nako": a credit book would have to offer everything OkCredit / Khatabook do); nothing of it was built or applied (a draft migration was tried only inside a rolled-back test transaction and removed). Next: Email reminders, then nearby-shop comparison, each starting with the owner's decisions. "सणाची ऑफर": from 7 days before a festival of the shop's group until the day, a Home card (Lite and Pro) and `/dashboard/customers/festival` — the owner types the offer once; it goes word for word on the festival wish picture (post and status sizes, shared from the phone) and into the message sent one customer at a time through `wa.me` with the stop line; nothing without an offer; customers who said no get nothing; no AI, no credits, nothing stored on the server. The stage 3 send list became the shared `CustomerSendList`. Refund policy and Terms: one-time payments part + summary line `legal.refund.s5`. Docs: AI pictures marked on in production (checked on the live pricing page), [docs/UPTIMEROBOT.md](docs/UPTIMEROBOT.md) (Marathi steps), [docs/META_APP_REVIEW.md](docs/META_APP_REVIEW.md) refreshed (Marathi guide, today's screens, reviewer on a complimentary Growth plan in Pro, `META_APP_LIVE=on` after approval). No migration. Checks (2026-12-13): lint, typecheck, unit 624/624, build pass; e2e Pro (fixed festival date) stage 5 2 passed + 1 skipped, stages 2–4 19/19, stage 5 today-check 1/1; Lite stages 3–5 14 passed + 1 skipped; phone check 360 px Lite mr, Pro hi/en: no sideways scrolling, no axe violations; test data removed (checked with SQL, no real shop touched). Words: [docs/COMPETITOR_FEATURES_STAGE_5_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_5_MARATHI.md) (25 new, none changed). Details: [docs/COMPETITOR_FEATURES_STAGE_5.md](docs/COMPETITOR_FEATURES_STAGE_5.md).

---

## COMPETITOR FEATURES — STAGE 4: JOIN-FOR-OFFERS QR AND CUSTOMER BIRTHDAYS (requested 2026-12-12)

**Status: DONE — DEPLOYED 2026-12-12 (release `7ec8f6c`).** Words, migration and deploy approved by the owner ("ho"); migration applied to production. On production with Lite on: stages 3 + 4 e2e 12/12, stages 1 + 2 9 passed + 1 expected skip; no runtime errors; test data removed (checked with SQL). Owner's request "QR आणि वाढदिवस, दोन्ही घे", with their answers (all the recommended options): the wish has no STOP line, one picture for everyone without the customer's name, day and month only (no year), reminder on the day only on Home (the birthdays page also lists the next 7 days). "ऑफरसाठी जोडा" QR: a sixth ready tool (`/dashboard/ready/join`, Lite and Pro) whose QR opens WhatsApp with "please send me your offers" to the shop's own number (WhatsApp, else phone; no number, no QR), shared as a picture or printed on A4; "माझे ग्राहक" links to it. Customer birthdays: optional day + month when adding a customer or in the new "नाव किंवा वाढदिवस बदला" fold (`customer_edit` rate limit), a Home card on the day (Lite and Pro), and `/dashboard/customers/birthdays` with one `wa.me` wish per customer, one picture and the next 7 days; customers who said no get nothing. Nothing is sent by the app; no AI, no credits. Migration `20261212162529_competitor_stage_4.sql` (two columns + checks; **applied to production 2026-12-12**; types match the real columns; advisors: nothing new; pgTAP on production, rolled back: 18/18, nothing left). Checks (2026-12-12): lint, typecheck, unit 609/609, build pass; e2e Pro stages 3+4 9 passed + 3 skipped until the migration (birthdays), stage 2 7/7; e2e Lite stages 2–4 16 passed + 3 skipped; the QR pictures read back correctly by a QR reader (Marathi and English, down to 30%); phone check 360 px Lite mr/hi/en and Pro mr/en: no sideways scrolling, no small targets, one axe note that is the sticky bar covering a 44 px link in one scroll position; test data removed (checked with SQL, no real shop touched). After the migration: e2e Pro stage 4 5/5 and stage 3 7/7, Lite stages 3+4 12/12 (two test-only fixes: the add form stays open for the next customer; the test's "said no" customer sets `opted_out_by`); phone check with birthday data (Lite mr, Pro hi/en): Home card, birthdays page, edit fold, add form all clear; test data removed again. Words: [docs/COMPETITOR_FEATURES_STAGE_4_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_4_MARATHI.md) (58 new, 1 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_4.md](docs/COMPETITOR_FEATURES_STAGE_4.md).

---

## COMPETITOR FEATURES — STAGE 3: CUSTOMERS, ORDER BUTTON, UPI QR, REFERRAL (requested 2026-12-12)
**Status: COMPLETED — deployed 2026-12-12** (owner's "Ho": words approved, migrations applied, release `c9f2f17`). Production check after the deploy (Lite on): stage 3 e2e 7/7 on dukaansathi.co.in, stages 1 and 2 9 passed + 1 expected skip (the trial is Pro only), no runtime errors, test data removed (checked with SQL, no real shop touched). Owner's request "ठीक आहे, पुढची स्टेज घे"; the owner chose all four: माझे ग्राहक + WhatsApp offers one by one from the owner's own WhatsApp (wa.me; Lite and Pro; pick from the phone's contacts with one consent tick; "नको म्हणाले" kept apart), "WhatsApp वर ऑर्डर करा" on every product of every website at once, UPI पेमेंट QR (UPI ID saved in the profile, checked with ₹1 from another phone; A4 print), मित्र दुकानदाराला सांगा (code and `/r/<code>` link; 20 AI post credits when a referred shop pays the ₹1,049 Lite setup, at most 5 a year, this month or next month in the last 10 days; data in `referral_rules`, given only by the signed `order.paid` webhook). Migrations `20261212141934_competitor_stage_3.sql` + `20261212145528_referral_fk_indexes.sql` (applied 2026-12-12; pgTAP on production, rolled back: stage 3 53/53, stage E payments 43/43, free trial 22/22; advisors only the known kinds). Checks (2026-12-12): lint, typecheck, unit 587/587, build pass; e2e Pro stage 3 5 passed + 2 skipped until the migration (UPI, referral), regressions 29 passed + 1 expected skip; e2e Lite 18 passed + 2 skipped; phone check 360 px mr/hi/en Lite and Pro: no axe violations, no sideways scrolling; test data removed (checked with SQL, no real shop touched). Words: [docs/COMPETITOR_FEATURES_STAGE_3_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_3_MARATHI.md) (107 new, 1 changed). Details: [docs/COMPETITOR_FEATURES_STAGE_3.md](docs/COMPETITOR_FEATURES_STAGE_3.md). After the migration: e2e stage 3 7/7 on Pro and 7/7 with Lite on (UPI and referral included), phone check of the saved UPI and print screens (Lite mr, Pro hi/en) clean, types match the database, test data removed.

## COMPETITOR FEATURES — STAGE 2: READY PICTURES (requested 2026-12-12)
**Status: COMPLETED — deployed 2026-12-12** (owner's yes: "हो, शब्द मंजूर, main वर deploy कर"; release `a3b1798`). Production check after the deploy (Lite on): stage 2 e2e 7/7 on dukaansathi.co.in, no runtime errors, test data removed (checked with SQL, no real shop touched). The owner asked me to suggest stage 2 and chose all four: दरपत्रक (rate card, prices saved to the profile), डिजिटल व्हिजिटिंग कार्ड (PNG + A4 print sheet of 10), रोजच्या शुभेच्छा (fixed approved list: 31 good-morning lines, festivals, 16 special days, Maharashtra-aware), Review मागण्याचा WhatsApp message (also on the Review QR step). Hub `/dashboard/ready` in Lite and Pro, card on both homes, a row on Lite My Dukaan. Pictures are drawn in the owner's browser from the shop's own details; phone share only (no Facebook/Instagram publishing), no AI, no credits, no migration. Checks (2026-12-12): lint, typecheck, unit 566/566, build pass; e2e Pro 77 passed (the one failure is the known `billing.spec.ts:122`, Vault test key removed on purpose), e2e Lite: stage 2 7/7 and lite, setup journey, stage 1, stage E all pass; phone check 360 px mr/hi/en Pro and mr Lite: no axe violations, no sideways scrolling, every picture looked at; test data removed (checked with SQL, no real shop touched). Words: [docs/COMPETITOR_FEATURES_STAGE_2_MARATHI.md](docs/COMPETITOR_FEATURES_STAGE_2_MARATHI.md) (172 new, none changed). Details: [docs/COMPETITOR_FEATURES_STAGE_2.md](docs/COMPETITOR_FEATURES_STAGE_2.md). Stage 3: see above.

---

## COMPETITOR FEATURES — STAGE 1 (requested 2026-12-12)
**Status: COMPLETED — deployed 2026-12-12** (owner's yes: words approved, migration applied, release `703ce39`). WhatsApp Status share (also on the Lite home's today's post), 7-day free trial (Starter/Growth; data in `billing_plans.trial_days`; offered only in Pro), Google profile score (under the Maps link box on the Google step). Merged into the Lite branch on 2026-12-12 with the owner's decisions: a shop in its trial that finishes the Automatic setup gets the free Starter month at once and the trial ends (migration `20261212062933_free_month_ends_trial.sql`, applied 2026-12-12; advisors show only the known kinds). Production check after the deploy: Lite smoke 1/1 and stage 1 on the Lite home and Google step 2/2 (the trial is Pro only), no runtime errors, test data removed (checked with SQL). Details: [docs/COMPETITOR_FEATURES_STAGE_1.md](docs/COMPETITOR_FEATURES_STAGE_1.md). Migration `20261212031302_free_trial.sql` (applied 2026-12-12 with the owner's yes). Stage 2: see above.

---

## PHASE 10 — DUKAANSATHI LITE & PRO (SIMPLE UI/UX)
**Status: IN PROGRESS.** Stage A (UI/UX audit, no code changes) **COMPLETED** (2026-12-08). Stage B (simple design system) built and checked 2026-12-08; the 3 paid billing tests ran and passed on 2026-12-11 with the owner's yes (temporary test key in Vault, deleted afterwards). Stage C (sign-in with mobile OTP or email, Lite/Pro modes, Lite profile) built and checked 2026-12-08, behind the `LITE_MODE` and `PHONE_LOGIN` server switches (both off in production). Stage F (simplify Pro: fold less-used options, nothing removed) built and checked 2026-12-10, words and Inbox decision approved and deployed 2026-12-11. Stage D (setup journey, written guides, one-page website, Review QR, AI "मला समजलं नाही, विचारा") built and checked 2026-12-11, words approved and **deployed 2026-12-11** (`*.dukaansathi.co.in` added in Vercel). Stage E (Lite payment ₹1,049, website year ₹199, free Starter month, domain interface) built and checked 2026-12-11: database applied, app on the branch, words approved and paid end-to-end tests passed (2026-12-11), **deployed 2026-12-11** (Razorpay `order.paid` added by the owner; production is on Razorpay live mode, so these are real payments). Lite launch work (owner's choice 2026-12-11: get Lite ready + check all of Phase 10; Facebook/Instagram do not block the setup while the Meta app is not Live) built and checked 2026-12-12, words approved, both migrations applied and **deployed 2026-12-12**; **Lite turned on in production** the same day with the owner's yes (`LITE_MODE=on`; `META_APP_LIVE` and `PHONE_LOGIN` not set). Plan and owner decisions: [docs/PHASE_10_MASTER_PROMPT.md](docs/PHASE_10_MASTER_PROMPT.md). Audit: [docs/PHASE_10.md](docs/PHASE_10.md).

### Stage A — findings (summary)
- 42 screens checked in Marathi on a 360 px phone (public, sign-in, onboarding, every signed-in screen); axe-core WCAG 2.2 AA, keyboard pass, phone-speed measurements on local and production.
- Good: one h1 everywhere, no sideways scroll, axe clean on 41/42 screens, signed-in pages LCP 1.4–1.9 s on production under phone conditions.
- P0: no mobile sign-in; new owners land in the full Pro app (no Lite mode or setup journey); English on Marathi owner screens (database templates, Meta permission codes, payment IDs, ISO dates); touch targets under 44 px.
- P1: public/legal pages English only; Billing 6 screens long; Create overloaded (39 taps); jargon; ~470 KB of fonts; onboarding dropdown and long optional steps; Inbox "Coming soon" tab; Analytics length.
- The 115 untranslated keys are admin-only, brand names or test-only — owner-facing strings are complete.
- Test data removed after every run (verified: 0 test shops, 0 temporary subscriptions).

### Stage B — simple design system (built and checked 2026-12-08)
- New building blocks in `components/ui/`: step screen header ("पायरी x / y") and big bottom action bar, status badge (icon + words) with the setup statuses in `lib/config/setup.ts`, step card, Lite | Pro switch (built, not shown until Stage C), confirm dialog (now used by every delete/disconnect/cancel), photo picker, chip; skip link on every layout.
- Audit fixes: templates, permission codes, payment IDs, dates and times in Marathi/Hindi (no "PM"); every touch target ≥ 44 px; About/Contact translated and policy pages with a Marathi/Hindi summary over the binding English text; ELI10 words in all Marathi strings (same words in Hindi); fonts trimmed; calendar contrast, header shop name, composer focus ring, domain note in DEPLOYMENT.md.
- mr and hi now have every English key (unit test enforces it). Marathi before/after list for the owner: [docs/PHASE_10_STAGE_B_MARATHI.md](docs/PHASE_10_STAGE_B_MARATHI.md). Details and test results: [docs/PHASE_10.md](docs/PHASE_10.md).
- Late fixes: the last loanwords on Posts/Calendar/Analytics (शेड्यूल → वेळ ठरलेली, प्रकाशित → लोकांना दाखवली, अयशस्वी → गेली नाही; same in Hindi), every button at least 44 px wide, Posts tabs wrap instead of scrolling off screen.
- Tests: lint, typecheck, build ✅; unit 424/424 ✅; end-to-end 59 passed + Premium/admin suites 25/25 ✅; the 3 paid billing tests need a temporary test key in Supabase Vault, which waits for the owner. Phone re-check (42 Marathi screens): touch targets under 44 px 132 → 3 (slide dots, on purpose), English on owner screens 24 → 3, axe problems 1 → 0. Test data removed after every run (verified with SQL).
- Front-end only: no migration, no new provider.

### Stage C — sign-in, Lite/Pro modes, Lite profile (built and checked 2026-12-08)
- Owner's decisions: products/services as their own list; opening hours by day + time (old text field kept); Lite has three tabs (माझा सेटअप · माझं दुकान · मदत); a server switch keeps Lite off in production until Stage D.
- C1 database: `profiles.preferred_mode`, server-only `pro_switch_granted_at` + `grant_pro_switch_to_active_owners()`, `businesses.opening_hours_weekly`, `business_offerings` (owner-only RLS, max 50). pgTAP 37.
- C2 modes (`LITE_MODE`): mode worked out on the server (`lib/modes/`); Lite \| Pro switch only when available (granted, paid plan, or setup complete in Stage D); Pro pages in Lite show "हे Pro मध्ये आहे"; Lite tabs, Lite home (one next step, today's post), Help with real contacts (guides and "ask" marked लवकरच).
- C4 profile journey (`/profile/<step>`): name, category, mobile, address, language (required), then photo, description (voice typing; "लिहायला मदत करा" tidies only the owner's words, 1 AI text credit), products/services, weekly hours, preview; My Dukaan in Lite changes one answer and comes back.
- C3 mobile sign-in (`PHONE_LOGIN`): "मोबाईल नंबरने" first, "ई-मेलने" second; 6-digit SMS code that fills itself where the phone allows; send-again after 60 s; code limits per number and per network address counted first (keyed hashes, server-secret gated `auth_rate_hit()`, fails closed); one account per person (Settings adds the missing mobile or email to the same account); every email-only place now handles mobile-only owners. pgTAP 16.
- **Deployed** with Stage B to production on 2026-12-09 (owner's go-ahead), both switches off: sign-in and hardening end-to-end tests on production 12 passed (2 skipped: need the mobile switch), main pages 200, no runtime errors, test data removed.
- **Launch steps done 2026-12-09:** Supabase Pro; leaked-password protection; email: custom SMTP through Resend and "Confirm email" on (already set in Supabase), email links now work on any phone or browser (token-hash templates), DMARC record added; checked end to end on production with a throwaway account (deleted). Reset mails may land in Gmail Spam. The two "Check your email" screens now say the link opens on any phone or computer, and the sign-up one also shows the Spam hint (owner-approved words, en/mr/hi). Details: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) → Supabase setup 5.
- 141 new Marathi strings and 4 changed for the owner to approve: [docs/PHASE_10_STAGE_C_MARATHI.md](docs/PHASE_10_STAGE_C_MARATHI.md).
- Details, limits and owner to-dos: [docs/PHASE_10.md](docs/PHASE_10.md#stage-c--sign-in-litepro-modes-lite-profile). Tests: lint, typecheck, build ✅; unit 462/462 ✅; pgTAP 37 + 16 ✅; end-to-end with both switches off 58 passed (the 3 failures: a test-locator fix and a timing re-run, both passing now, and the paid billing test that still waits for the Vault test key); Lite suite 4/4, mobile sign-in suite 5 passed + 1 skipped with the switch on, admin 4/4. Test data removed after every run (verified with SQL).

### Stage D — setup journey, guides, website, Review QR, AI "ask" (built and checked 2026-12-11, deployed 2026-12-11)
- Owner's decisions (2026-12-11): website comes with Automatic setup (optional on Manual; builder and preview now, going public with the Stage E payment); address `<name>.dukaansathi.co.in`; Google profile Done on a real Google Maps link ("Google तपासत आहे" after sending), Review QR Done on the saved review link; Free plan 1 Facebook + 1 Instagram (plan data).
- Database: `business_setup` (chosen path — owners may choose only MANUAL —, "later" steps, Google links, finish seen), `shop_websites` (address, look, DRAFT/PUBLISHED/CLOSED, approved snapshot; public only on the Automatic path, guarded by a trigger), `public_shop_website()` (the only thing visitors read), public `shop-websites` bucket (re-encoded WebP copies), `setup_questions` counter (10 per shop per IST day, 3 per minute; owners cannot read it, given back only within 2 minutes), `billing_plans.max_accounts_per_channel`. Migrations `20261211012241`, `20261211012831`, `20261211134136`, all applied. pgTAP 51 + 5.
- "सेटअप कसा करायचा?": Automatic (₹1,049 once, "लवकरच" until Stage E) or Manual (free, works now). Statuses only from `summarizeSetup()` from saved proof; "नंतर करतो" never counts as Done; setup complete = required profile answers + every required step Done (website optional on Manual) → after "सगळं तयार!" the Lite \| Pro switch.
- Every step: what and why, true status, the owner's own details ready to copy, a short written guide (checked against the official Google, Facebook and Instagram help pages; never asks for a password or phone code — unit test), "मला समजलं नाही, विचारा", "नंतर करतो".
- One-page website: address suggested from the shop name in English letters (`श्री गणेश किराणा` → `shri-ganesh-kirana`), two looks, preview in a phone frame built only from the owner's profile, "हे बरोबर आहे" freezes the snapshot; `proxy.ts` sends `<slug>.dukaansathi.co.in` to `/site/<slug>`.
- Review QR from the saved Google review link only (PNG, SVG, print card; owner-only, `no-store`). Facebook/Instagram connect from the step with the existing Meta login; the Accounts page offers one button per channel that still has room.
- AI "मला समजलं नाही, विचारा": `answerSetupQuestion()` (owner's request 2026-12-08, in CLAUDE.md), prompt only in `services/ai/prompts.ts`, mock in tests, nothing stored or logged, not counted against plan credits.
- Where owners find it: My Dukaan "माझा डिजिटल सेटअप" card (Pro, today), Help guides + ask box; with `LITE_MODE=on` the Lite home after the 5 required profile answers.
- Found and fixed: the Lite home waited for all 9 profile answers (now the 5 required ones, with a link for the rest); "website" spelled "वेबसाइट" everywhere; the AI question limit could be got round by reading the counter (closed).
- Words: 221 new, 2 changed, 2 removed (en/mr/hi), **approved by the owner 2026-12-11**: [docs/PHASE_10_STAGE_D_MARATHI.md](docs/PHASE_10_STAGE_D_MARATHI.md).
- Tests: lint, typecheck, build ✅; unit 491/491 ✅; pgTAP 51 + 5 ✅; advisors only the known kinds; end-to-end full suite 59 passed, then the 2 fixed/slow tests re-run ✅ (Free plan 1/1, content 7/7, setup journey 2/2); the paid billing test still waits for the Vault test key; Lite 6/6 ✅. Phone check (360 px, mr/hi/en, 17 screens each): no sideways scroll, no axe problems; "ऐच्छिक" shown twice on the Website step — fixed. Test data removed (SQL).
- **Deployed** 2026-12-11 with the owner's yes: main fast-forwarded to `da2fab5`, Vercel production READY, `*.dukaansathi.co.in` added to the Vercel project (verified). Checked on production with the e2e test user and test shop (removed afterwards, checked with SQL): choice screen, Manual journey 0/4, Google step ("Google तपासत आहे", wrong link refused, Maps link saved), ask box opens (not sent: no paid AI call), Review QR PNG `no-store`, Facebook step, website preview + approval stays a draft (`/site/<name>` 404, not in `public_shop_website()`), setup pages and Help 200 with no sideways scroll; no runtime errors. Shop addresses: an unknown `<name>.dukaansathi.co.in` gives 404; `www`, `dashboard`, `admin` and two-level names open the app as before.
- Owner to-dos (details in [docs/PHASE_10.md](docs/PHASE_10.md#stage-d--setup-journey-written-guides-one-page-website-review-qr-ai-ask)): `META_APP_LIVE=on` when the Meta app is Live; the Automatic prices are now billing data (Stage E).

### Stage E — Lite payment, website year, free Starter month, domains (built and checked 2026-12-11, deployed 2026-12-11)
- Owner's decisions (2026-12-11): only `<name>.dukaansathi.co.in` for now ("स्वतःचं नाव — लवकरच"; registrar interface + mock only); the ₹199 website year counts from the day the website first goes public (year 1 in the ₹1,049); the free Starter month only for shops on the Free plan, said before payment, Razorpay subscriptions never touched.
- Database (`20261211152312_lite_payment`, applied): `billing_products` (`lite-setup` ₹1,049, `website-yearly` ₹199, data), `billing_orders` written only by the signed `order.paid` webhook (amount checked against the price, never applied twice), the Automatic path set only by a paid Lite order, `shop_websites.paid_until` (closed for visitors after it, renewal adds a year and reopens), `billing_grant_free_month()` (server secret; paid order + Automatic setup complete + Free plan + once; exact 1 month, nothing charged), team list `admin_automatic_setups()`. pgTAP 43.
- App: Razorpay one-time orders behind `services/billing/` (mock in tests); pay button on the choice screen and a "move to Automatic" card on the Manual journey; the page waits for the webhook and hides every pay button meanwhile; website step shows the paid year, renewal from 30 days before, closed state; free month on finishing ("Pro सुरू करा"), continuing Starter starts its first charge when the month ends; reminders (website 30/15/7/1/0, free month 7/3/1) as Home cards and in the bell; one-time payments named on Billing; team page "ऑटोमॅटिक सेटअप"; `services/domains/` interface + mock.
- Words: 54 new and 5 changed (en/mr/hi), **approved by the owner 2026-12-11**: [docs/PHASE_10_STAGE_E_MARATHI.md](docs/PHASE_10_STAGE_E_MARATHI.md).
- Paid tests (owner's yes, temporary Vault key deleted afterwards): billing with paid tests 6/6, Stage E 3/3 (pay → Automatic → website public with its paid year → Billing), setup journey 2/2. Found and fixed: "already paid" counted orders of a deleted shop (now the current shop only). Test data removed (SQL).
- Tests: lint, typecheck, build ✅; unit 509/509 ✅; pgTAP `lite_payment` 43/43 (before and after applying), `setup_journey` 51/51, `plan_channels` 5/5, `billing` 36/36 (2 old Premium-plan expectations updated) ✅; advisors only the known kinds; end-to-end Stage E 2 passed + 1 skipped (paid flow, needs the Vault test key), setup journey 2/2, Free plan 1/1, billing/Home/hardening/sign-in 26 passed (the billing security test needs the paid test). Phone check (Marathi, 360 px): no sideways scroll, no axe problems. Test data removed (SQL).
- **Deployed** 2026-12-11 with the owner's yes (after `order.paid` was added to the Razorpay webhook): main fast-forwarded to `08bf863`, Vercel production READY, no runtime errors. Checked on production with the e2e test user and test shop, without pressing pay (no Razorpay order, no money): choice screen with ₹1,049 and the real pay button, Manual "move to Automatic" card, the owner cannot set the Automatic path, website stays a draft (`/site/<name>` 404), setup/Billing/Home/My Dukaan/Help 200 with no sideways scroll; test data removed (SQL).
- Owner to-dos (details in [docs/PHASE_10.md](docs/PHASE_10.md#stage-e--lite-payment-website-year-free-starter-month-domains)): production is on Razorpay live mode (since 2026-12-04), so the first real ₹1,049 payment is the full live check of `order.paid` (can be refunded from the Razorpay dashboard); registrar later; email/SMS reminders need a sender and a scheduled job; refund policy line for one-time fees; the paid end-to-end tests are done.

### Stage F — simplify Pro (built and checked 2026-12-10, deployed 2026-12-11)
- Owner chose Stage F next (UI/UX first); Stages D and E are not started. Rule: no feature removed, less-used options folded away (native `<details>`).
- New building blocks: `SeeAll` (first rows, "सर्व पाहा" for the rest) and `FoldSection` (card that opens from its heading).
- Create: writing box first; examples only while the box is empty; type and language behind one row ("काय बनवायचं" with the choice under it, and "बदला"); one big "बनवा" button; drafts moved to their own screen `/dashboard/create/drafts` (Create shows one card with the newest draft; after "बनवा" the owner lands there with the new draft highlighted).
- Billing: usage first 3 rows, plan cards 4 key points, last 3 payments; the rest under "सर्व पाहा". Pricing page unchanged.
- Analytics: three headline numbers first, then tips and likes/comments; activity, posts, publishing, usage and export folded; custom dates folded.
- My Dukaan: "इतर सर्व" grouped like the menu; Brand Kit colours folded under "रंग बदला". Edit a post: call to action, style, template and notes under "अजून पर्याय" (open by themselves on an error); AI instructions folded. Poster: text fields folded.
- Not changed: Carousel (already folded in Phase 9).
- Inbox (owner's decision 2026-12-11): not a bottom tab while it is "लवकरच" — phones show 4 tabs; Inbox is listed last in My Dukaan under "लवकरच येत आहे" and stays in the desktop menu with its badge. It becomes a tab again by itself once built (`BOTTOM_TABS`, `lib/config/navigation.ts`). No new words.
- Words: 4 new and 2 changed Marathi strings (same in Hindi), **approved by the owner 2026-12-11**: [docs/PHASE_10_STAGE_F_MARATHI.md](docs/PHASE_10_STAGE_F_MARATHI.md).
- Front-end only: no migration, no new provider, no new environment variable.
- Phone re-check (Marathi, 360 px, before → after): Create 3.0 → 1.4 screens (words 225 → 122, primary-looking buttons 6 → 2), Analytics 5.0 → 1.9, Billing 6.5 → 3.6, Edit a post 3.8 → 2.9, Poster 4.2 → 3.4. Hindi and English the same; no sideways scroll, no axe problems. Fixed during the check: the English options row wrapped; label and choice are now stacked.
- Tests: lint, typecheck, build ✅; unit 463/463 ✅; no database change (pgTAP not needed); full end-to-end 62 passed, then the 1 Stage F test fix re-run ✅ (content 7/7, Create 7/7); the paid billing test still waits for the Vault test key (its 2 following tests did not run). Test data removed after every run (verified with SQL). Details: [docs/PHASE_10.md](docs/PHASE_10.md#stage-f--simplify-pro).
- UI/UX skill pass (owner's request): checked the 7 screens against the ui-ux-pro-max rules and fixed what it found: keyboard focus no longer hidden under the phone header/tabs (WCAG 2.2 AA), headings in order, pressed states on every button and fold, "बनवा" always answers a tap and says what to write, even heading lines. Dark mode, 130 % font and landscape were already fine. 1 new string. Tests ✅ (unit 463/463, affected e2e 31 passed).
- Inbox change checked: unit 464/464 ✅, content 7/7 and Create 7/7 e2e ✅, axe clean (light and dark) ✅.
- **Deployed 2026-12-11** with the owner's yes (main → `a230da8`): checked on dukaansathi.co.in with the e2e test user (4 tabs, Inbox in My Dukaan, empty-box hint, main pages 200, no sideways scroll, no runtime errors); test data removed (SQL).

### Lite launch — Lite ready for production + full Phase 10 check (deployed and Lite on 2026-12-12)
- Owner's decisions (2026-12-11): get Lite ready and check every Phase 10 acceptance point; while the Meta app is not Live, Facebook and Instagram say "Facebook ची मंजुरी बाकी", never count as Done and do not block "सगळं तयार!" (setup = profile + Google + Review QR, + website on Automatic); the switch stays after "सगळं तयार!"; with `META_APP_LIVE=on` they are required again.
- Database: `20261211192948_lite_launch` **applied** (`setup_mark_finished(p_secret)`, free month with `p_social_required`); `20261212050126_setup_finish_server_only` **applied 2026-12-12** after the deploy (owners can no longer write the finish mark; Pro switch grant run again). pgTAP `lite_launch` 16.
- Found and fixed: a Manual shop that later paid for Automatic never got its free month; in Pro the header (logo + switch + bell) did not fit a 360 px phone.
- Production owners (count only): 6 with posts keep Pro, 4 without a shop and 1 shop without posts start in Lite.
- Tests: lint, typecheck, build ✅; unit 511/511 ✅; pgTAP dry runs `lite_launch` 16/16, `setup_journey` 51/51, `lite_payment` 43/43, `lite_profile` 37/37 ✅; advisors only the known kinds; end-to-end with Lite off 50 passed, Lite on 12 passed, new Meta-pending test 1/1 in Lite and Pro (skips need other switches; paid billing tests not run, need the Vault test key). Phone check, 14 screens × mr/hi/en at 360 px: no sideways scroll, 44 px targets, no axe problems. Test data removed (SQL).
- Words: 2 new ([docs/PHASE_10_LITE_LAUNCH_MARATHI.md](docs/PHASE_10_LITE_LAUNCH_MARATHI.md)) and the Stage C words (141 new, 4 changed), **approved by the owner 2026-12-12**.
- Deployed and Lite on (owner's yes, 2026-12-12): words → deploy → migration part 2 → `LITE_MODE=on` in Vercel + redeploy → production check with the e2e test user (new owner → Lite → Manual setup → "सगळं तयार!" → Pro → switch) passed, test data removed (SQL). Found during the check and fixed: the free-month flag on the finish card always read "already given" (wrong column in a Stage E read; no real shop affected). Details: [docs/PHASE_10.md](docs/PHASE_10.md#lite-launch--getting-lite-ready-for-production-and-checking-phase-10-2026-12-1112).

### Next
Lite is on in production (2026-12-12). Owner's to-dos: the real ₹1,049 live test; `META_APP_LIVE=on` once the Meta app is Live; SMS provider + TRAI DLT before `PHONE_LOGIN=on`. Still open from Stage C: SMS provider + TRAI DLT, CAPTCHA decision. Nothing else has been started.

---

## PHASE 9 — UX REFRESH & AI STUDIO
**Status: IN PROGRESS.** Stage 1 **COMPLETED** (2026-11-21), Stage 2 and Stage 3b **COMPLETED** (2026-11-22). Details: [docs/PHASE_9.md](docs/PHASE_9.md).

### Stage 1 — completed features
- Dashboard composer "What shall we make today: a reel, a poster or a WhatsApp status?": one sentence (or example) → reel script, poster text, WhatsApp message, post, offer or festival copy in one tap, type and language cards, remaining AI posts shown; draft kept if AI fails
- "Write with AI" directly on the content page
- Grouped navigation (Create content / Reach customers / My shop), business card, attention bell (failed posts, accounts to reconnect)
- Devanagari fonts (Mukta, Baloo 2, self-hosted), illustrated tool cards, compact profile strip and plan card

### Files created
- `components/dashboard/composer.tsx`, `components/ai/write-with-ai-button.tsx`, `lib/services/ai-content.ts`, `lib/content/quick-title.ts`, `tests/e2e/experience.spec.ts`, `docs/PHASE_9.md`

### Files modified
- `app/dashboard/page.tsx`, `app/dashboard/layout.tsx`, `app/dashboard/content/ai-actions.ts`, `app/dashboard/content/[id]/page.tsx`, `components/layout/dashboard-nav.tsx`, `components/content/quick-action-card.tsx`, `lib/config/{content,languages,navigation}.ts`, `lib/data/publishing.ts`, `lib/validation/content.ts`, `app/globals.css`, `app/layout.tsx`, i18n (en/mr/hi), `tests/unit/hardening.test.ts`, `package.json` (@fontsource/mukta, @fontsource/baloo-2)

### Database / environment
- No migrations, no new environment variables, no new paid services

### Tests performed
- Unit 205/205 · lint · typecheck · build · E2E 52/52 with mock providers (3 new UX tests + 49 regression; 3 older dashboard assertions updated for the new heading and the business card in the menu)

### Stage 3a — direct posters (completed 2026-11-21)
- AI designs the whole poster with the owner's own lines (OpenAI GPT Image 2.6 Sunburst); owner must confirm text, price and offer before it can be published (server-enforced)
- New metered feature `direct_poster`: Free 3 / Starter 30 / Growth 70 per month; burst limit 6 per 10 minutes
- Tests: unit 214/214 · pgTAP direct_poster 9/9 · E2E 54/54 across the final runs (incl. 2 new direct-poster tests) · one real OpenAI poster through the app (exact Marathi text)
- Files: `services/media/providers/openai.ts`, `lib/media/fit-aspect.ts`, `components/media/{direct-poster-panel,confirm-direct-poster}.tsx`, prompt + service + actions + provider selection, migration `20261121145815_direct_poster.sql`, tests (unit 8, pgTAP 9, e2e 2), CLAUDE.md media rule (documented exception)
- Env: `OPENAI_API_KEY` (set in Vercel, Sensitive); optional `DIRECT_POSTER_PROVIDER`, `DIRECT_POSTER_MODEL`

### Premium plan (2026-11-21)
- ₹999/month: AI texts 1500, AI posters 120, AI pictures 80, saved posters 1000, reels 200, posts 600 (migration `20261121160050_premium_plan.sql`); `RAZORPAY_PLAN_PREMIUM` set (test mode), checkout verified on production

### Stage 2 — ideas, weekly progress, template previews (completed 2026-11-22)
- Dashboard "Ideas for today": upcoming festivals (curated calendar to Oct 2027, `lib/config/festivals.ts`) and everyday ideas per shop group, rotated daily; one tap fills the composer (AI still runs only on "Make it")
- "This week" strip: days with content made (IST, Monday–Sunday) and real counts of content made and posts published
- Poster editor: each template shows a small real rendering with the owner's own text and picture
- Tests: unit 226/226 (+12 ideas/calendar/week) · lint · typecheck · build · E2E 48/48 run (experience, media, foundation, content, AI, direct poster, hardening, publishing, analytics; billing not re-run — unchanged); 1 old composer locator scoped to the "Make it as" group
- No migration, no new env vars, no new paid API

### Stage 3b — reel voiceover (completed 2026-11-22)
- Reel storyboard page: "Make voiceover" reads the owner's own saved voiceover lines aloud (Sarvam Bulbul v3, female/male voice, mr/hi/en); MP3 plays with the preview and downloads
- Metered `voiceover`: Free 3 / Starter 20 / Growth 50 / Premium 100; burst 10 per 10 min (migration `20261122055753_voiceover.sql`)
- Tests: unit +12 · pgTAP voiceover 10/10 · E2E media 6/6 (mock voice, and once with real Sarvam)
- Env: `SARVAM_API_KEY` (set in Vercel, Sensitive); optional `VOICE_PROVIDER`, `VOICE_MODEL`

### Stage 3b — free stock photos (completed 2026-11-22)
- "Free photos" in every picture picker: search Pixabay (category suggestions in mr/hi/en), tap to save as the owner's own picture (browser downloads from Pixabay, server checks the file and confirms the photo id with Pixabay); photographer shown on the media page
- Pexels replaced by Pixabay (Pexels stopped issuing API keys); searches cached 24 h; burst limits; not metered
- Migration `20261122061947_stock_photos.sql` (source type `STOCK`); unit +9; E2E media 7/7; verified live on production (search + save)
- Env: `PIXABAY_API_KEY` (set in Vercel, Sensitive); optional `STOCK_PROVIDER`

### Accounts per post (completed 2026-11-22)
- One post to several accounts at once; limit per plan from the database: Free 1 / Starter 1 / Growth 2 / Premium 4 (migration `20261122075556_accounts_per_post.sql`)
- All accounts validated before any job is created; per-account results; pricing page shows the limit

### Channels per plan (completed 2026-11-22)
- Free: ONE account, Facebook Page or Instagram (owner's choice); Starter: Facebook, Instagram, Google Business Profile; Growth/Premium: all channels
- Plan data (`allowed_channels`, `max_connected_accounts`, migration `20261122083040_plan_channels.sql`), checked when connecting and publishing
- Tests: unit +6, pgTAP 4/4, E2E plan-channels + full publishing suite on Premium 8/8

### Premium Autopilot (completed 2026-11-22)
- Every Monday 5 posts prepared (festivals, shop ideas, owner's own offers) as drafts; owner approves each (or all) with one tap; approved posts scheduled on Facebook + Instagram at the chosen time; WhatsApp coming soon
- Owner-approved exception to "AI only on a tap" (Premium + turned on, once a week, never published without approval) — CLAUDE.md
- Migration `20261122085946_autopilot.sql` (settings, posts, secret-gated generator functions, hourly cron); `/api/autopilot/run`
- Tests: unit +7 (+1 route check), pgTAP 12/12, E2E 3/3 on Premium; fixed: generator route was behind the login redirect

### Reel video (MP4) and Reels / Shorts publishing (completed 2026-11-29)
- Storyboard page → **Make video**: the owner's phone renders the SAVED storyboard (pictures with a slow zoom, on-screen text in mr/hi/en, shop name, progress bars, cross-fades, saved voiceover) into a 720×1280 H.264 MP4 with WebCodecs + `mp4-muxer` — free, no video service
- Uploaded straight to `<owner_id>/videos/<content_id>/` with a one-time signed upload link; the server checks the file by content (MP4 boxes: H.264, 9:16, 8–60 s, AAC/Opus/none) and keeps one current VIDEO asset per reel; download, media library, content page
- Publish: Instagram Reels (`media_type=REELS`, waits for processing, retries with the same container), Facebook Reels (`video_reels` start → upload by URL → finish), YouTube Shorts (`videos.insert` resumable upload); Instagram needs AAC sound (Chrome on phones); YouTube keeps uploads private until Google audits the app
- Migration `20261129041351_reel_video.sql` (+ recorded fix `20261129041415`): VIDEO asset type, `video/mp4`, 50 MB videos (pictures stay 3.5 MB), MP4 uploads only in `videos/` or `publishing/`
- Tests: unit +10 (`reel-video.test.ts`), pgTAP `reel_video.test.sql` 11/11 on the live database, E2E `reel-video.spec.ts` (real browser rendering; Free 3/3, Premium Facebook Reel + YouTube Short)

### Autopilot reels (completed 2026-11-30)
- Premium Autopilot: one of the week's 5 posts is a reel (owner's setting "Include a reel each week", default on): AI reel script + a storyboard built from it; on **Approve** the owner's phone makes the MP4 (with the voiceover if the owner added one) and it is scheduled as a Reel on Facebook + Instagram; nothing is published without the tap
- Migration `20261129183008_autopilot_reels.sql` (`include_reel`, `autopilot_due` returns it, `autopilot_save` stores a reel's storyboard); reel captions now use the hook and script
- Safety fix: a local test server shares the database, and its generator run prepared 5 mock posts for a real Premium shop; those rows were removed and the 5 credits released at once, and test mode now prepares ONLY the test shop
- Tests: unit +3, pgTAP `autopilot_reels.test.sql` 5/5 (live, rolled back), E2E `autopilot.spec.ts` 3/3 on Premium (reel approved → video made → Facebook + Instagram Reel jobs)

### Google Business Profile and YouTube setup (in progress, 2026-11-22)
- Privacy Policy `/privacy` and Terms `/terms` pages (Google Limited Use statement, data deletion) — also for Meta App Review
- Google Cloud project "Dukaan Sathi": YouTube Data API + Business Profile APIs enabled, OAuth consent screen (Testing) and web client; `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` set in Vercel; verified on production: both Connect buttons reach Google sign-in with the right client, redirect URI, scopes and PKCE
- Business Profile API access: first application (with Anand Agro Agencies' profile) was declined at once (name/website/profile did not match the applicant). Plan (owner's decision): build everything around Dukaan Sathi — own domain, Dukaan Sathi's own verified Business Profile with that website, support email on the domain, re-apply after 60 days
- Until approval Google Business Profile shows "Coming soon" (`GBP_API_ACCESS=approved` turns it on); YouTube connection stays available
- Waiting: API approval. Support email set (2026-12-01): `SUPPORT_EMAIL=supportdukaansathi@gmail.com` in Vercel, shown on `/privacy`, `/terms` and their footer

### Own domain (completed 2026-12-01)
- `dukaansathi.co.in` (Hostinger) uses Vercel nameservers; Vercel DNS zone enabled; apex, `www` (→ apex) and `dashboard` serve the app with SSL
- Owner added the new URLs in Supabase Auth (Site URL + redirect), Meta (app domain, privacy/terms, OAuth redirect) and Google (redirect URIs, branding, authorized domain)
- `NEXT_PUBLIC_SITE_URL=https://dukaansathi.co.in` (email links, OAuth redirect URIs, canonical URLs); production page visits to the old `*.vercel.app` address get a 308 to the domain (`lib/utils/canonical-host.ts`); API routes stay reachable there (webhooks, schedulers)

### Production readiness review (2026-12-02)
- Walked through every dashboard page on production; checks green (lint, typecheck, unit, build), scheduler healthy (no overdue/stuck jobs, 0 cron failures in 3 days)
- Fixed: Media "Reel videos" filter showed an empty button (missing `media.filter.VIDEO`); calendar now also shows posts scheduled/published on channels (`listPostsBetween`, `listUpcomingPosts`) — before, posts scheduled from Publish or Autopilot never appeared there; AI pictures marked "Coming soon" on plans and usage while `MEDIA_PROVIDER` is unset; stale copy (YouTube hint, media share hint, pricing note said posting was not available); 4 plans laid out 2×2
- Marathi: 667 owner-facing strings translated (was ~45% English in Marathi mode); admin stays English-first; Hindi still partial
- New test `tests/unit/i18n-keys.test.ts`: every config-driven translation key exists (catches empty labels)
- No migration, no new environment variables

### Launch fixes (2026-12-02, owner: "fix all this")
- Paid prices approved as final: `is_price_final = true` (migration `20261202051815_launch_readiness`, applied to production) — the "not final yet" line is gone; same migration adds the three Autopilot foreign-key indexes (performance advisor)
- Hindi: 668 owner-facing strings translated; Marathi and Hindi now cover every owner-facing key (test enforces it; admin, brand names and test-payment texts stay English)
- Public pages (home, pricing, login, signup, not-found, auth error) follow a मराठी / हिन्दी / English switch (cookie `ds_lang`, set by a Server Action); onboarding starts in the visitor's language and pre-selects it
- Content "Schedule" renamed "Plan a date" / status "Planned" (calendar date only; posting stays in Publish › Schedule)
- Raw platform error text on failed posts moved behind a "Technical details" tap
- Baseline Content-Security-Policy header (`object-src 'none'; base-uri 'self'; frame-ancestors 'none'; upgrade-insecure-requests`)
- Retried the failed Nov 29 reel on @agrimitraa (owner approved): published
- Still owner-only: `MEDIA_PROVIDER=gemini` in Vercel, custom SMTP + confirm email, Razorpay live, Meta App Review

### Owner's shop: complimentary Premium (2026-12-03)
- Owner's decision: the app owner's own shop keeps Premium free of charge. New subscription provider `complimentary` (migration `20261203032104_complimentary_plan.sql`): no payment provider, nothing to cancel or renew; the billing page says "Complimentary plan" and hides price, renewal and Cancel. Added for the owner's shop by SQL (until 2099); the earlier Razorpay test-mode Premium is no longer the entitling subscription

### Premium AI video clips (completed 2026-12-03)
- Owner's decision: storyboard reel limits stay as they are; Premium gets **12 AI video clips a month** (Google Veo Lite, 8 s, 9:16, 720p; about ₹35 a clip). Plan data: feature `ai_video` (Premium 12, others 0; migration `20261203052330_ai_video.sql`)
- Storyboard scene → **Make AI video (8 s)** (confirm, uses 1): the prompt is built on the server from the SAVED scene's "what to show" (visuals only); the page checks every few seconds; the clip is checked by content, stored in the reel's `clips/` folder and becomes the scene's moving background (preview, reel MP4, Autopilot reels). Failures, refusals and clips stuck over 10 minutes release the credit. Other plans see "AI video for scenes: Premium plan"
- Veo model found automatically (Lite, then Fast) unless `VIDEO_MODEL` is set; same `GEMINI_API_KEY`
- Tests: unit +5 (`ai-video.test.ts`), pgTAP `ai_video.test.sql` 9/9 (live, rolled back) and `premium_plan.test.sql` updated, E2E `ai-video.spec.ts` (Premium, mock provider) 2/2; reel video, publishing, media, Autopilot and hardening E2E re-run and passing
- Fixed: CSP `upgrade-insecure-requests` only on Vercel (it broke local http runs)
- Not yet checked live: one real Veo clip on production (owner to try)

### Owner UX round (completed 2026-12-03)
- AI video (Premium) on every reel scene card; other plans see one Premium note
- Dashboard: "Quick actions" removed (owner's choice); the "Write in your words" composer stays
- Calendar: tap a day → its posts; from today on, **Schedule a post on this day** lists ready posts → publish page preset to that day 10:00 IST → back to the day after scheduling
- Reel video and preview drawn by one function (`drawReelFrame`): text in the middle, typed letter by letter, shop name on top, the shop's uploaded photos behind scenes without a picture. Google profile photos: Coming soon (needs Business Profile API approval)
- Tests: unit `owner-ux.test.ts` (6), E2E calendar scheduling (Premium publishing 9/9), AI video 2/2, content/reel/experience/Autopilot/media re-run. See `docs/PHASE_9.md`

### Carousels, several photos at once, native voices (completed 2026-12-05)
- Owner's request. More Indian languages (Gujarati, Bengali, Tamil and others) are planned for a later phase and were not started
- **Carousel** content type (AI cover line, 3–6 slide points, caption). The editor (`/dashboard/content/[id]/carousel`) handles 2–10 slides, poster designs, 4:5 or 1:1, own/AI/stock pictures, several photos at once as slides, reorder and remove. A save counts as 1 saved poster; re-saving replaces the old slide files
  - Publishing: Instagram gets one carousel post and Facebook one multi-photo post; WhatsApp and Google get the cover. Slides come from the saved record on the server; **Try again** re-signs every slide
  - Migrations `20261205035234_carousel.sql` and `20261205035253_carousel_retry_check.sql` (`content_items.carousel`, `CAROUSEL` type, `publishing_retry_job` with slide links)
- **Several photos at once** in every Upload photo button (media library, poster, reel scenes, carousel), up to 10 per pick, each checked on its own
- **Native voiceover voices** (Sarvam Bulbul v4 Flash): Marathi 5 female + 3 male, Hindi 5 + 5, English 5 + 5, with free samples. A voice reads only its own language; Priya and Rahul are kept for older voiceovers; male/female labels checked by measured pitch
- Tests: unit 349 (carousel 20, upload-photos 4, voiceover); pgTAP `carousel.test.sql` 15/15 live (rolled back); E2E `carousel.spec.ts` 3/3 (Free plan, mock: make, save, re-open, publish to Instagram, other owner). Full E2E suite re-run (Free plan): all pass, with billing 6/6 (temporary mock Vault secret, removed after), media 7/7 and Premium publishing 9/9 (temporary test Premium). Fixed a phone layout overflow on the content page and three out-of-date test lookups. See `docs/PHASE_9.md`

### Voice recommended for the language of the lines (completed 2026-12-05)
- Owner's request: the voiceover picker recommends a voice that fits the language the owner's lines are written in (Marathi, Hindi or English)
- The server works out the language from the SAVED voiceover lines (`detectTextLanguage()`, `lib/utils/text-language.ts`; local word and letter rules, no service), else uses the reel's language. The picker shows that language's native voices, marks one female and one male voice **Recommended** (Marathi Ishita/Nilesh, Hindi Ritu/Sunny, English Ritu/Sunny), lists them first and pre-selects the female one. A note explains when the lines are in another language than the reel's setting
- The same language is used to check the chosen voice and to make the voiceover, so a Hindi voice never reads Marathi lines (and the other way round). The browser still sends only the item and the voice
- Tests: unit 354 (`voiceover.test.ts` +5: Marathi/Hindi/English lines, nukta spellings, mixed lines, fallback, recommended voices); E2E `media.spec.ts` 7/7 (Hindi lines → Hindi voices recommended; all lines rewritten in Marathi in a Hindi reel → Marathi voices, `mr-nilesh` voiceover saved with language `mr`). No database change. See `docs/PHASE_9.md`

### Carousel swipe, Marathi/Hindi photo search, AI limit message (completed 2026-12-05)
- Owner's request. **Carousel editor**: the arrow buttons under the preview are gone; the owner swipes the picture left or right (keyboard arrows and the dots work too). **Add slide** and **Add photos as slides** sit right under **Save carousel**; the slide list is folded into **All slides (n)**
- **Free photos in Marathi/Hindi**: Pixabay only understands English, so Devanagari search words are translated to English on the server (Sarvam Translate, `searchWordsInEnglish()`, about 4 paise a search, cached 30 days) and the grid says which words were used. English searches are not sent anywhere. If translation fails the owner's own words are searched. Pinterest has no API for re-using its pictures (they belong to other people), so it was not used
- **Broken photos in the grid**: Pixabay picture links expire after 24 hours; an old cached result is now searched again, and a picture that still fails falls back to Pixabay's small preview or is hidden
- **"Too many requests" on AI photos** was really Google's limit 0 for image generation on the key's free tier (waiting does not help). Such errors now say the AI service limit is used up and nothing was taken from the plan. Fix: billing on the key's Google AI Studio project (also needed for AI video)
- AI copy with a stray `_` inside a Marathi/Hindi word ("मिळ_ते") is cleaned when it is generated
- Tests: unit 366 (`translate.test.ts` 10, `ai.test.ts` +2); E2E `carousel.spec.ts` 3/3 (swipe, keys, folded list, buttons under Save) and `media.spec.ts` 8/8 (Marathi search, expired links). No database change. See `docs/PHASE_9.md`

### AI video in parts (completed 2026-12-05)
- Owner's request: one 8-second AI video made from the whole storyboard came out poorly, so the reel's AI video is now made **in parts of about 8–10 seconds**. This replaces "one AI video for the whole reel"
- The saved storyboard is split into parts of whole scenes, at most 10 s each (`splitIntoParts()`). **Write AI video parts** (1 AI writing credit): AI rewrites the owner's scenes separately for each part, as a direction for the video AI (English, visuals only) and a short summary for the owner in the reel's language (`writeVideoParts()`, the one AI entry point besides `generateMarketingContent()`)
- The owner then makes the parts' videos **one by one** (1 AI video each, given back when it fails): "Part 1 video is ready. Now make the video for part 2." Each part's video plays behind its own scenes without a picture, stretched to fit (at least 0.75× speed), in the preview and the MP4
- If the storyboard changes after the parts were written, the parts must be written again (checked on the server); their old videos are removed
- Migration `20261205090910_ai_video_parts.sql` (`content_items.ai_video_plan`, reels only, 1–8 parts)
- Tests: unit 373 (`ai-video.test.ts` rewritten, `owner-ux.test.ts`); pgTAP `ai_video.test.sql` 16/16 live (rolled back); E2E `ai-video.spec.ts` 2/2 (mock AI and video, temporary test Premium removed after) and `reel-video.spec.ts` 3/3 (Free plan: preview and MP4 unchanged). Live check on production: AI wrote 3 good parts for a 20 s Marathi reel; Google refused the part video (the key has no Veo model: billing needed), nothing charged. When the video AI is unavailable for the app's key or its limit is used up, the owner now sees "AI video is paused for now. Nothing was taken from your plan" instead of "contact the administrator". Live AI video still needs billing on the Gemini key's Google project (Veo is paid-tier only). See `docs/PHASE_9.md`

### AI video model: Gemini Omni Flash (completed 2026-12-05)
- With billing on and a new key Google still refused: Veo was shut down on the Gemini API on 2026-10-22. Part videos are now made by **Gemini Omni Flash** (`gemini-omni-1.2-flash`, Interactions API, background mode, same `GEMINI_API_KEY`; `services/video/providers/omni.ts` replaces `veo.ts`)
- Each part's video is as long as the part (`partClipSeconds()`, 3–10 s); no speech in the clip; about ₹60 for a 10 s part (paid tier only)
- Full reel live on production: 3 AI part videos + Marathi voiceover + reel MP4 (20 s, 720×1280) made through the app; test shop and temporary Premium removed
- Burst limit for AI videos raised from 5 to 10 per 30 minutes (owner's decision): every part of the longest reel (8) fits in one sitting; the monthly plan limit still caps the spend
- Tests: unit 379, E2E `ai-video.spec.ts` 2/2 (mock). **Live on production: part 1 of a 20 s Marathi reel made in about 37 s (8 s, 720×1280 H.264), shown in the preview; 11 of 12 AI videos left.** Test shop and temporary Premium removed. No database change. See `docs/PHASE_9.md`

### Installable app and premium colours (completed 2026-12-05)
- Chrome on the owner's phone said "This app cannot be installed": the manifest opened the app as a browser tab (`display: browser`), which Chrome only adds as a shortcut. Now `display: standalone`, `start_url` and `id` `/dashboard`, `scope` `/`, plus maskable 192/512 icons (logo inside the safe circle on the brand green). Chrome reports no installability errors. Owners install from Chrome ⋮ → Install app; an old shortcut must be removed first
- Premium colours from the logo (deep green `#023f2e`, saffron `#fe9f07`) on every screen: green-gradient main buttons, a saffron "Make it" / sign-up button, a green welcome banner and phone header with the light logo, coloured icons per content type (one colour each, set in `CONTENT_TYPE_TONES`), soft card shadows, warm off-white page; dark mode kept. Every text/background pair checked for WCAG AA contrast
- Brand colours live in `BRAND_COLORS` (`lib/config/site.ts`) and CSS tokens (`app/globals.css`); no change to features, data or prices
- No migration, no new environment variables, no new paid services
- Tests: unit 379 · lint · typecheck · build · E2E on the local build 55 passed, 16 skipped (Premium/admin), billing paid flow not re-run (temporary test secret not set; only the checkout colour changed). `hardening.spec.ts` now checks standalone, scope and the four icons. See `docs/PHASE_9.md`

### Dashboard redesign (completed 2026-12-06)
- Owner's request: mobile-first, premium and simple, in Marathi, Hindi and English; dark green `#023f2e`, large tap targets, icons with labels
- **Five bottom tabs**: Home, Create, Calendar, Inbox, My Dukaan; every other section opens from My Dukaan (since 2026-12-11 Inbox is off the bar while it is "Coming soon", listed in My Dukaan — Phase 10, Stage F)
- **Home**: today's ready post (festival / offer / product) with **Post now** and **Edit**; this week's real numbers (posts made and published, likes, comments). Reach says "Coming soon" (needs Meta's insights permissions); Autopilot posts stay on the Autopilot page
- **Create**: prompt box with **voice typing** (the phone's own speech recognition in Marathi/Hindi/English; nothing recorded or sent to us); **Your drafts** from the database (same on every phone); **change a draft with a message** below it ("make it shorter", quick changes, voice) with **Undo** (1 AI post per change, undo free); poster designs in the shop's **Brand Kit** colours with the logo in the footer (on when a Brand Kit is set, can be turned off, saved with the poster)
- **Publish sheet**: Facebook, Instagram and WhatsApp, each with text written for that platform (editable); **Now**, **Pick time** or **Next free slot**. WhatsApp is shared from the owner's phone (always now, no credit)
- **Posts**: Scheduled, Published and Failed tabs, **Try again** on failed
- **Calendar**: week view first, **weekly posting times** (up to 21; suggested evening times); free times link straight to scheduling. They never publish by themselves
- **Inbox**: honest "Coming soon" (Facebook/Instagram comments and messages, keyword auto-replies on Growth/Premium). Needs Meta's comment and messaging permissions and App Review
- **My Dukaan**: Brand Kit (logo + two colours, live preview), shop details, connected accounts, plan and billing
- Migrations `20261206201312_brand_kit.sql`, `20261206203139_posting_slots.sql`, `20261206204807_redesign_fk_indexes.sql` (applied to production; RLS per operation, composite FKs with covering indexes)
- Tests: unit 402; pgTAP `redesign.test.sql` 16/16 live (rolled back); E2E on the local build (mock providers): experience 7/7 (drafts, change with a message + Undo, voice typing, Brand Kit poster), full suite 55 passed / 7 skipped (Premium/admin), billing pricing + Free limits 2/2, Premium publishing 10/10 (temporary Premium subscription, removed). See `docs/PHASE_9.md`
- **Password-reset email** (reported 2026-12-06): Supabase accepted the request but production still uses Supabase's built-in test sender (2 mails an hour, team addresses only, often Spam). Fix = custom SMTP through Resend (owner step, `docs/DEPLOYMENT.md` → Supabase setup 5). The "Check your email" screen now mentions Spam/Promotions and offers **Send the link again** after 60 s

### Logo and app icon (completed 2026-12-04)
- The owner's logo in every page header (dark-mode copy with light letters), the shop tile as the browser-tab icon, the square app icon for the phone home screen (`apple-icon`, `manifest.webmanifest`) and the Meta/Google app icon (`docs/brand/`), and a link-preview image for WhatsApp/Facebook
- Tests: E2E hardening 7/7 (icons, manifest, preview image, header logo), unit 320. See `docs/PHASE_9.md`

### Razorpay live mode (2026-12-04)
- Razorpay verified the website. Production now uses the live keys (entered by the owner in Vercel), the three live monthly plans and the live webhook (secret in Vault `razorpay_webhook_secret`). Preview stays on test mode
- Before that, two test-mode subscriptions (owner's test shops) activated through signed webhooks with no failed events
- First real payment (2026-12-04): ₹199 Starter captured; `subscription.activated`, `charged` and `authenticated` arrived signed with the live secret and were processed; the plan became active. See `docs/DEPLOYMENT.md` (Razorpay)

### Policy pages for Razorpay live mode (completed 2026-12-03)
- New public pages `/about`, `/contact`, `/refund-policy` (Cancellation & Refund), `/shipping-policy` (Shipping & Delivery), linked with Pricing, Terms and Privacy in every public footer; Razorpay needs them before it gives live keys
- Operator name, phone and address on the Contact page come from server settings (`BUSINESS_LEGAL_NAME`, `SUPPORT_PHONE`, `BUSINESS_ADDRESS`)
- Owner: set those in Vercel, redeploy, then add the website in Razorpay (Business website details). Live keys come after Razorpay verifies it (about 3 working days)
- Tests: unit 317, E2E hardening 7/7. See `docs/PHASE_9.md`

### Reel round 2 (completed 2026-12-03)
- "AI is not set up": the Gemini key lists no Veo model (Veo is paid tier only). The Lite model is now tried anyway and Google's reason is logged; the owner needs billing on the key's Google project
- Scene time follows the text (1–8 s, about 15 letters a second; short texts 1–3 s), also while typing and with "Fit times to text"; with a longer voiceover all scenes stretch alike
- One Premium AI video for the whole reel (from the saved scenes, behind every scene without a picture, loops; remove / make again) instead of one per scene
- Scenes fold into short rows (tap to edit; folded after save)
- Tests: unit 316, E2E ai-video 2/2, media + reel-video 10/10, Autopilot (Premium) 3/3. See `docs/PHASE_9.md`

### Next
- Google Search Console: domain property `dukaansathi.co.in` verified (2026-12-01, TXT record in Vercel DNS); submit `sitemap.xml`
- After approval: connect a real Business Profile and publish one post end to end

---

## PHASE 8 — PRODUCTION HARDENING & LAUNCH
**Status: COMPLETED** (2026-11-19). Details: [docs/PHASE_8.md](docs/PHASE_8.md). Guides: [DEPLOYMENT](docs/DEPLOYMENT.md), [SECURITY](docs/SECURITY.md), [OPERATIONS](docs/OPERATIONS.md).

### Completed work
- Security review of auth, authorization, RLS, storage, secrets, webhooks, uploads, admin; no P0/P1 found. Removed test `mock_webhook_secret` from production Vault; recorded an unrecorded migration; HSTS
- Structured, redacted server logs (`lib/observability/log.ts`) across all server modules; error monitoring via `instrumentation.ts` (`[unhandled]` + digest shown to users as "Reference")
- `GET /api/health` (app + database)
- Per-user burst limits for AI text/pictures, reels, poster exports, publishing and social connections (`rate_limit_hit()`), in front of the Phase 5 monthly limits
- Error boundaries use `retry()`; root `error.tsx` and `global-error.tsx`
- Vercel functions moved to Mumbai (`bom1`) next to the database
- Launch UX: landing copy no longer says "coming soon"; favicon, Open Graph, canonical URLs, robots.txt, sitemap.xml; `lang` on dashboard content
- Docs: DEPLOYMENT, SECURITY, OPERATIONS, PHASE_8; README, ARCHITECTURE, e2e README

### Files created
- `lib/observability/log.ts`, `instrumentation.ts`, `app/api/health/route.ts`, `lib/security/rate-limit.ts`, `lib/config/rate-limits.ts`, `app/error.tsx`, `app/global-error.tsx`, `app/robots.ts`, `app/sitemap.ts`, `app/icon.svg`, `vercel.json`
- `supabase/migrations/20261119164803_rate_limits.sql`, `supabase/tests/database/rate_limits.test.sql`, `tests/unit/hardening.test.ts`, `tests/e2e/hardening.spec.ts`
- `docs/PHASE_8.md`, `docs/DEPLOYMENT.md`, `docs/SECURITY.md`, `docs/OPERATIONS.md`

### Files modified
- 25 server modules (logger), `lib/billing/usage.ts`, `lib/services/publishing.ts`, social connect route (burst limits), `components/layout/route-error.tsx`, error boundaries, `components/ui/states.tsx`, `app/layout.tsx`, `app/page.tsx`, `app/pricing/page.tsx`, `app/dashboard/layout.tsx`, accounts page, `lib/config/site.ts`, `next.config.ts`, i18n (en/mr/hi), `types/database.ts`, `tests/unit/billing.test.ts`, docs

### Database migrations
- `20261119164803_rate_limits.sql` — `rate_limit_counters` (RLS on, no API access), `rate_limit_hit()` (definer, `auth.uid()` only, anon revoked)
- History fix: `20261119003500_media_assets_business_owner_index` recorded (had been applied via SQL editor)

### Environment variables
- None new. `vercel.json` sets the function region. Production Vault no longer contains `mock_webhook_secret`

### Tests performed
- Unit 199/199 · pgTAP rate limits 13/13 · E2E 49/49 (6 hardening + 43 regression, mock providers) · lint · typecheck · build · `npm audit` 0 · advisors · production smoke checks (see docs/PHASE_8.md)

### Known limitations
- Supabase Free plan (no restorable backups, can pause) — upgrade to Pro before real customers; email confirmation off until custom SMTP; Razorpay test mode; Meta app in development mode; AI pictures, WhatsApp and Google not configured; no CSP yet; fresh-environment migration replay not run here (no Docker)

### Technical debt
- Patch-level dependency updates deferred until after launch; analytics computed on demand (no rollups); admin pages English-first

### Recommended next step
- No further phases are planned. Complete the owner-side launch checklist in docs/DEPLOYMENT.md, then monitor `/api/health`, `/admin/system` and Vercel logs.

---

## PHASE 7 — ANALYTICS, ADMIN & BUSINESS INTELLIGENCE
**Status: COMPLETED** (2026-11-19). Details: [docs/PHASE_7.md](docs/PHASE_7.md).

### Completed features
- Owner analytics at `/dashboard/analytics`: overview tiles (content created, published, upcoming, publishing success, AI content, connected channels) with previous-period comparison (no % when the previous period is empty), daily/weekly activity charts with table view, breakdowns by type, status, language and channel, publishing stats, scheduler delay, recent failures, WhatsApp delivery/read, AI and media usage, plan usage this month
- Date presets Today / 7 / 30 / 90 days / This month / Last month / Custom, all in India time; invalid custom ranges explained
- Deterministic insights (no AI), stating the numbers they use
- Platform engagement (Facebook reactions/comments/shares, Instagram likes/comments) through `Connector.getContentMetrics`, refreshed only on request (cooldown, batched per account); "no data" kept distinct from zero
- CSV exports (content, publishing, usage) of the owner's own data, formula-safe
- Admin area `/admin` (overview, businesses + detail, users + detail, subscriptions, usage, publishing, system health): explicit SQL grant, server-side checks in pages and database, read-only, every view audited
- en complete; mr/hi analytics texts; admin English-first

### Files created
- `lib/analytics/{range,types,insights,series,csv}.ts`, `lib/data/{analytics,admin}.ts`, `lib/auth/admin.ts`, `lib/services/analytics.ts`
- `components/analytics/{charts,range-picker,refresh-engagement-button}.tsx`, `components/admin/ui.tsx`
- `app/dashboard/analytics/{page,actions}.ts(x)`, `app/dashboard/analytics/export/route.ts`, `app/admin/layout.tsx` and pages (`page`, `businesses`, `businesses/[id]`, `users`, `users/[id]`, `subscriptions`, `usage`, `publishing`, `system`)
- 2 migrations, `supabase/tests/database/analytics.test.sql`, `tests/unit/analytics.test.ts`, `tests/e2e/analytics.spec.ts`, `docs/PHASE_7.md`

### Files modified
- `services/publishing/{types,providers/meta,providers/mock}.ts` (metrics adapter), `lib/services/publishing.ts` (shared credential helper), `lib/config/navigation.ts` (Analytics live), settings page (admin link for admins), `app/globals.css` (chart tokens), i18n, `types/database.ts`, `tests/unit/config-sync.test.ts`, docs

### Database migrations
- `20261119144232_analytics_owner.sql` — `admin_users`, `admin_audit_logs`, `publishing_metrics`, indexes, `analytics_business_overview()` (invoker), `publishing_save_metrics()` (server secret)
- `20261119144416_admin_foundation.sql` — `admin_is_admin()`, internal `admin_authorize()`, nine read-only audited `admin_*` functions

### Database tables
- New: `admin_users`, `admin_audit_logs`, `publishing_metrics`

### RLS policies
- Owners read their own `publishing_metrics`; `admin_users` and `admin_audit_logs` have no API access (admin functions only); owner analytics runs as the owner under existing RLS

### Environment variables
- None new

### External integrations
- Meta Graph API (existing permissions) for engagement counts

### Tests performed
- Unit 191/191 · pgTAP analytics 31/31 · E2E 43/43 with mock providers (4 analytics/admin + 39 regression) · lint · typecheck · build · advisors
- Live production data verified through the analytics and admin functions

### Known limitations
- No reach/impressions/views (insights permissions not requested); no Google Business Profile / YouTube metrics; usage history starts with Phase 5 metering; admin access granted via SQL; admin pages English-first

### Technical debt
- Analytics computed on demand (no rollups); revisit with real volume

### Recommended next phase
- Phase 8 — Production Hardening & Launch

---

## PHASE 6 — SOCIAL / WHATSAPP / PUBLISHING
**Status: COMPLETED** (2026-11-19). Details: [docs/PHASE_6.md](docs/PHASE_6.md).

### Completed features
- Connected accounts: Facebook Pages + linked Instagram professional accounts (Facebook Login for Business), WhatsApp Business (Embedded Signup v4), Google Business Profile and YouTube (Google OAuth, PKCE); status, reconnect, disconnect (tokens deleted; Google revoked); Meta deauthorize/data-deletion callback
- Provider abstraction (`Connector`): Meta (Facebook photo/text posts, Instagram image posts with server JPEG conversion), WhatsApp (approved MARKETING templates via Marketing Messages API to opted-in customers, max 50 per send), Google Business Profile (STANDARD posts with photo + CTA), YouTube (connect only: needs video export), mock provider for tests
- Publish flow from any Ready content: channel choice, caption from saved AI copy, picture from posters/pictures, live preview, channel validation (`CHANNEL_RULES`), publish now or schedule (India time, 5 min–30 days), explicit confirmation
- Publishing jobs QUEUED → SENDING → PUBLISHED/FAILED, CANCELLED; exactly-once sending, duplicate protection, limited automatic retry (rate limits), explicit retry, stuck-job handling, attempt history, external post id/link; content becomes PUBLISHED
- Scheduler: Supabase pg_cron + pg_net → `/api/publishing/run` only when jobs are due (server secret)
- WhatsApp compliance: opted-in customer list with consent source, STOP replies opt out (signed Meta webhook), opt-in re-checked at send time, per-recipient delivery status
- Billing: new `social_publishing` entitlement (Free 10 / Starter 60 / Growth 200) on the Phase 5 ledger; failed publishing is never charged
- Publishing dashboard (Scheduled / Sending / Published / Failed / Cancelled), accounts page, WhatsApp customers page, publish history on content pages; en complete, mr/hi main texts

### Files created
- `services/publishing/{types,env,crypto,http,connect,registry,runner}.ts`, `services/publishing/providers/{meta,meta-shared,whatsapp,google,mock}.ts`
- `lib/config/publishing.ts`, `lib/publishing/{compose,prepare-media}.ts`, `lib/data/publishing.ts`, `lib/services/publishing.ts`, `lib/validation/publishing.ts`
- `app/api/social/[connector]/{connect,callback}/route.ts`, `app/api/publishing/run/route.ts`, `app/api/webhooks/meta/route.ts`, `app/api/webhooks/meta/deauthorize/route.ts`
- `app/dashboard/publishing/{page,actions}.ts(x)`, `app/dashboard/accounts/{page,actions}.ts(x)`, `app/dashboard/accounts/whatsapp/page.tsx`, `app/dashboard/content/[id]/publish/{page,actions}.ts(x)`
- `components/publishing/{badges,job-card,job-actions,publish-form,disconnect-account-button,whatsapp-signup-button,contact-form,contact-actions}.tsx`
- 3 migrations, `supabase/tests/database/publishing.test.sql`, `tests/unit/publishing.test.ts`, `tests/e2e/publishing.spec.ts`, `docs/PHASE_6.md`

### Files modified
- `lib/config/{billing,content,navigation,site}.ts` (social_publishing feature, PUBLISHED filter/publishable statuses, nav, public webhook/scheduler routes), content detail page (Publish button + history), i18n, `types/database.ts`, `tests/unit/config-sync.test.ts`, `package.json` (sharp), docs (README, ARCHITECTURE, `.env.example`, e2e README), two older tests updated for the new behaviour

### Database migrations
- `20261119095729_publishing.sql` — 8 tables, RLS, secret-gated functions, social_publishing entitlement + `billing_reserve_for`, content guard (PUBLISHED by the system only), pg_cron/pg_net scheduler
- `20261119100517_publishing_narrow_grants.sql` — per-role function grants
- `20261119101107_publishing_whatsapp_recipients.sql` — opt-in re-checked at send time

### Database tables
- New: `social_accounts`, `social_account_credentials`, `publishing_jobs`, `publishing_job_payloads`, `publishing_attempts`, `whatsapp_contacts`, `whatsapp_messages`, `publishing_webhook_events`

### RLS policies
- Owners read their own accounts, jobs, attempts, WhatsApp messages; CRUD their own WhatsApp contacts (own business only); credentials, payloads and webhook events have no API access. All job/account state changes only through definer functions requiring the server secret (no service-role key)

### Environment variables
- `PUBLISHING_SERVER_SECRET` (= Vault `publishing_server_secret`), `SOCIAL_TOKEN_ENCRYPTION_KEY`, `META_APP_ID`, `META_APP_SECRET`, `META_LOGIN_CONFIG_ID` (set in production); `META_WHATSAPP_CONFIG_ID`, `META_WEBHOOK_VERIFY_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (not set yet → "Not set up yet"); Vault `publishing_runner_url`; tests `PUBLISHING_PROVIDER=mock`

### External integrations
- Meta Graph API v27.0 (Facebook Pages, Instagram, WhatsApp), Google OAuth / YouTube Data API / Business Profile APIs, Supabase pg_cron + pg_net

### Tests performed
- Unit 168/168 · pgTAP publishing 52/52 · E2E 39/39 with mock providers (7 publishing + 32 regression) · lint · typecheck · build · advisors
- Live on production: Meta connect (5 Pages + 4 Instagram), Facebook publish now, scheduled Instagram post published by pg_cron with real permalink

### Known limitations
- Meta app in development mode (other businesses need App Review + Business Verification); WhatsApp needs Tech Provider status + approved templates; Google Business Profile needs API access approval; YouTube/Reels/Facebook video wait for video export; no carousels/stories; prepared pictures kept in the owner's private folder

### Technical debt
- Vercel functions still run in `iad1`; WhatsApp and Google paths verified only with mocks/unit tests so far

### Recommended next phase
- Phase 7 — Analytics, Admin & Business Intelligence (publishing history, external post ids and WhatsApp statuses are ready to be analysed)

---

## PHASE 5 — SUBSCRIPTIONS, CREDITS & BILLING
**Status: COMPLETED** (2026-11-19). Details: [docs/PHASE_5.md](docs/PHASE_5.md).

### Completed features
- Data-driven plans (Free ₹0, Starter ₹199, Growth ₹499 — placeholder prices) and monthly entitlements per feature (`billing_plans`, `plan_entitlements`)
- Auditable usage ledger (`usage_ledger`: allocation, usage reserve → commit/release, plan-change top-up) enforced server-side on the real operations: AI copy, AI pictures, reel storyboards, saved posters; limit messages with "View plans"
- Razorpay Subscriptions (monthly auto-renew) behind `BillingProvider` (Razorpay REST + mock); plan amount verified against Razorpay before checkout; checkout signature verified server-side
- Signed, idempotent webhooks as the only source of subscription/payment state (`billing_process_webhook()`, secret in Supabase Vault); out-of-order events handled; upgrade cancels the superseded subscription; cancel at period end
- Public pricing page, billing dashboard (plan, status, usage, payment history), "Your plan" card on the dashboard; en complete, mr/hi partial

### Files created
- `lib/config/billing.ts`, `lib/billing/{state,usage,format}.ts`, `lib/data/billing.ts`
- `services/billing/{types,signature,provider,webhook}.ts`, `services/billing/providers/{razorpay,mock}.ts`
- `app/api/billing/webhooks/[provider]/route.ts`, `app/dashboard/billing/{page,actions}.ts(x)`, `app/pricing/page.tsx`
- `components/billing/{plan-card,checkout-button,cancel-subscription-button,activation-watcher,usage-list,action-error}.tsx`
- 2 migrations, `supabase/tests/database/billing.test.sql`, `tests/unit/billing.test.ts`, `tests/e2e/billing.spec.ts`, `docs/PHASE_5.md`

### Files modified
- Metered actions: `app/dashboard/content/ai-actions.ts`, `app/dashboard/media/actions.ts`, `app/dashboard/content/[id]/storyboard/actions.ts`; media components (limit errors); dashboard home (plan card)
- `lib/config/{site,navigation}.ts`, i18n, `types/database.ts`, `tests/unit/config-sync.test.ts`, `.env.example`, docs (README, ARCHITECTURE, CLAUDE.md, e2e README)

### Database migrations
- `20261119015138_billing.sql` — billing tables, RLS, seeds, usage + webhook functions, grants
- `20261119024319_billing_past_due_no_access.sql` — paid access only while ACTIVE

### Database tables
- New: `billing_plans`, `plan_entitlements`, `business_subscriptions`, `billing_payments`, `usage_ledger`, `billing_webhook_events`

### RLS policies
- Plans/entitlements: read-only for everyone; subscriptions, payments, ledger: owner read-only; webhook log: no access. All writes only inside narrow `security definer` functions (no service-role key in the app)

### Environment variables
- `BILLING_PROVIDER`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (Sensitive), `RAZORPAY_PLAN_STARTER`, `RAZORPAY_PLAN_GROWTH`, optional `RAZORPAY_WEBHOOK_SECRET`; Vault `razorpay_webhook_secret`. Tests: `BILLING_PROVIDER=mock`, `BILLING_MOCK_WEBHOOK_SECRET` + temporary Vault `mock_webhook_secret`

### External integrations
- Razorpay (test mode) on production: subscription checkout, webhooks, cancellation verified live

### Tests performed
- Unit 126/126 · pgTAP billing 36/36 · E2E 32/32 with mock providers (6 billing + 26 regression) · lint · typecheck · build
- Live (production, Razorpay test mode): Starter checkout paid → webhooks authenticated/charged/activated processed → ACTIVE, payment CAPTURED; cancel at period end ✔; forged webhook 401; mock endpoint 404 in production

### Known limitations
- Placeholder prices; Razorpay test mode only; no proration (upgrade = new cycle); limits reset by calendar month (IST); no GST invoices, refunds UI or admin plan editor

### Technical debt
- Vercel functions still run in `iad1`; supabase advisors list intentional definer entry points

### Recommended next phase
- Phase 6 — Social / WhatsApp / Publishing (publishing can be metered through `withUsage()`)

---

## PHASE 4 — MEDIA / REEL / VIDEO ENGINE
**Status: COMPLETED** (2026-11-19). Details: [docs/PHASE_4.md](docs/PHASE_4.md).

### Completed features
- Media asset foundation (`media_assets`) and private storage (`business-media` bucket, owner folders, signed URLs, server-side file inspection)
- Poster / social creative workflow from any content item: visual template (the 7 Phase 2 templates + Simple), sizes 1:1 / 4:5 (default) / 9:16 / 16:9, editable texts from saved AI copy and the business profile (badge only from the owner's price/offer), optional picture, live canvas preview (Devanagari-correct), save, download, make another version
- Image generation provider abstraction (`MediaProvider`: Gemini image + mock), explicit-only, one generation at a time per owner (database lock), no retries; visual-only prompts (no text/prices/logos in pictures)
- Reel storyboard from saved Phase 3 reel copy (no extra AI call): 3–8 timed scenes (TEXT/PRODUCT/IMAGE/BRAND/CTA…), edit text/voice-over/visual/type/transition, ±1 s durations (total 8–60 s), reorder/add/remove, assign pictures, 9:16 in-browser preview, save
- Video renderer interface (`VideoRenderer`); video export shows "Coming soon" — no paid video API
- Media library (filter, open, download, delete), media detail, "Posters & media" on content pages, Media in navigation
- Generation status GENERATING / READY / FAILED (never READY on failure; stale generations marked FAILED)

### Files created
- `lib/config/{media,poster-templates}.ts`, `lib/media/{poster-layout,poster-defaults,storyboard,image-file,browser-image}.ts`, `lib/data/media.ts`, `lib/services/media.ts`, `lib/validation/media.ts`, `lib/ai/error-messages.ts`
- `services/media/{types,prompts,provider,service}.ts`, `services/media/providers/{gemini,mock}.ts`
- `app/dashboard/media/{page,actions}.ts(x)`, `app/dashboard/media/[id]/{page,not-found}.tsx`, `app/dashboard/content/[id]/poster/page.tsx`, `app/dashboard/content/[id]/storyboard/{page,actions}.ts(x)`
- `components/media/{poster-canvas,poster-editor,picture-picker,storyboard-editor,reel-preview,delete-media-button,upload-picture-button,media-badges}.tsx`
- 3 migrations, `supabase/tests/database/media.test.sql`, `tests/unit/media.test.ts`, `tests/e2e/media.spec.ts`, `docs/PHASE_4.md`

### Files modified
- Content detail page (media card), navigation (Media), i18n (en complete; mr/hi key labels), `next.config.ts` (Server Action body 4 MB), `app/globals.css`, `types/database.ts`, `.env.example`, `.gitignore`, `playwright.config.ts` (optional browser proxy), docs (README, ARCHITECTURE, CLAUDE.md, e2e README)
- Phase 3 compatibility (minimal): `services/ai/output.ts` (maxLength in schema, one-paragraph reel script), `services/ai/prompts.ts` (one-line values), `services/ai/providers/gemini.ts` (thinking MINIMAL, 1024 output tokens, token-count logs, shared blocked reasons), `app/dashboard/content/ai-actions.ts` (shared error messages), default model `gemini-3.5-flash-lite`

### Database migrations
- `20261118202852_media_engine.sql` — `media_assets` + RLS + guard trigger; `content_items.storyboard` (REEL only, object ≤ 32 KB); bucket + storage policies
- `20261118203349_media_generation_lock.sql` — one GENERATING asset per owner
- `20261119003500_media_assets_business_owner_index.sql` — FK index (applied via SQL Editor; idempotent)

### Database tables
- New: `media_assets`. Extended: `content_items.storyboard`. Storage: `business-media` bucket.

### RLS policies
- `media_assets`: owner-only select/update/delete; insert only for own business and own content (WITH CHECK on insert/update); no anon access
- `storage.objects` (`business-media`): owner-folder select/insert/delete; no update; bucket private

### Environment variables
- Server-only: `MEDIA_PROVIDER` (unset in production = AI pictures off), `MEDIA_MODEL` (default `gemini-3.1-flash-image`); reuses `GEMINI_API_KEY`. Tests: `MEDIA_PROVIDER=mock`, `MEDIA_MOCK_SCENARIO`. Production `AI_MODEL` = `gemini-3.5-flash-lite`.

### External integrations
- Supabase Storage (private). Gemini image model wired but not enabled in production (not tested live; may need a paid tier).

### Tests performed
- Unit 107/107 · pgTAP media 22/22 (+ content 31/31, ai 8/8) · E2E 26/26 with mock providers (5 Phase 4 + 21 regression) · lint · typecheck · build · Supabase security advisors clean
- Real-world on production with real Gemini text: grocery OFFER Marathi → 4:5 poster ✔; mobile shop REEL Hindi → 6-scene storyboard, edited, previewed, saved ✔; salon POST English → 1:1 creative ✔

### Known limitations
- No video file export yet ("Coming soon"); no logo on posters (profile logo is an external URL); AI pictures off in production
- Signed URLs expire after 1 hour; files ≤ 3.5 MB; poster fonts depend on the device

### Technical debt
- Vercel functions still run in `iad1` although `bom1` is configured
- Gemini model availability varies; models are set by `AI_MODEL` / `MEDIA_MODEL`

### Recommended next phase
- Phase 5 — Subscriptions, Credits & Billing (credit accounting can wrap `generateMarketingContent` / `generateMarketingImage`)

---

## PHASE 3 — AI CONTENT ENGINE
**Status: COMPLETED** (2026-11-18). Details: [docs/PHASE_3.md](docs/PHASE_3.md).

### Completed features
- Provider abstraction (`services/ai/`): `AIProvider` interface, Google Gemini provider (`@google/genai`, structured JSON output, thinking level LOW, 45 s timeout, no automatic retries), deterministic mock provider with failure simulation (refused in production)
- Single server-side entry point `generateMarketingContent()`; prompts only in `services/ai/prompts.ts` with factuality rules (no invented prices, discounts, specifications, contacts, guarantees); owner text quoted as data
- Per-type structured output (POST, OFFER, POSTER, WHATSAPP, REEL, FESTIVAL, OTHER) validated and normalized (`services/ai/output.ts`)
- Generation in English, Marathi and Hindi with 6 tones, templates and business context/preferences
- Create flow "Generate and review": generate, edit every field, regenerate with suggestions or own instructions, restore previous version, save as draft
- Edit page: generate from saved details without overwriting saved copy until Save; detail page: read-only AI copy with Copy text
- Duplicate-click protection; generation only on explicit user action; friendly errors with Try Again

### Files created
- `services/ai/{types,output,prompts,provider,service}.ts`, `services/ai/providers/{gemini,mock}.ts`
- `lib/config/ai.ts`, `app/dashboard/content/ai-actions.ts`, `app/dashboard/content/[id]/edit/edit-ai-copy.tsx`
- `components/ai/{ai-content-panel,ai-copy-view,copy-text-button}.tsx`, `components/ai/ai-field-label.ts`
- `supabase/migrations/20261118185844_ai_generated_copy.sql`, `supabase/tests/database/ai.test.sql`
- `tests/unit/ai.test.ts`, `tests/e2e/ai.spec.ts`, `docs/PHASE_3.md`

### Files modified
- `lib/marketing/context.ts` (`buildAIContentRequest`), `lib/validation/content.ts` (tone, generated copy, `aiGenerateSchema`), `lib/services/content.ts` (copy + server-set AI metadata), `types/database.ts`
- Create flow/page, edit and detail pages, `components/content/{content-form,content-type-card}.tsx` (tone select; re-selecting a preselected type fixed), dashboard hint
- `lib/i18n/messages/*`, `vitest.config.mts`, `tests/e2e/{helpers,content.spec}.ts`, `.env.example`, `README.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `tests/e2e/README.md`

### Database migrations
- `20261118185844_ai_generated_copy.sql`: `content_items` gains `tone`, `generated_copy jsonb` (object, ≤ 12 KB), `ai_provider`, `ai_model`, `ai_generated_at`

### Database tables
- No new tables; `content_items` extended. Prompts, instructions and raw responses are not stored.

### RLS policies
- Unchanged: existing owner-only `content_items` policies cover the new columns (verified by `ai.test.sql`).

### Environment variables
- Server-only: `AI_PROVIDER` (`gemini`), `AI_MODEL` (`gemini-3.5-flash-lite` since Phase 4; was `gemini-3.5-flash`), `GEMINI_API_KEY` (Sensitive, set in Vercel by the owner). Tests: `AI_PROVIDER=mock`, `AI_MOCK_DELAY_MS`, `AI_MOCK_SCENARIO`.

### External integrations
- Google Gemini API (server-side only).

### Tests performed
- Unit 77/77 · pgTAP ai 8/8 (+ Phase 1 24/24, Phase 2 31/31) · E2E 21/21 with the mock provider · lint · typecheck · build
- Real Gemini on production: grocery (Marathi, Local), mobile shop (Hindi, Energetic), salon (English, Premium) — 3/3 pass, correct language, no invented prices or specifications

### Known limitations
- No server-side rate limits or credits yet (Phase 5); duplicate clicks prevented in the UI only
- One previous version kept for undo; generated copy not searchable
- Model availability depends on Google (`gemini-3.8-flash` was overloaded during testing)
- Marathi/Hindi UI translations partial

### Technical debt
- Vercel functions run in `iad1` although `bom1` is configured
- Default model id must be revisited when Google retires `gemini-3.5-flash`

### Recommended next phase
- Phase 4 — Media / Reel / Video Engine (reuse `generated_copy` for posters and reel scripts)

---

## PHASE 2 — CORE DASHBOARD & CONTENT WORKFLOW
**Status: COMPLETED** (2026-11-19). Details: [docs/PHASE_2.md](docs/PHASE_2.md).

### Completed features
- Dashboard home: IST greeting, profile-completion prompt, 5 quick actions, real content counts, recent content
- One reusable create flow (type → details → review → save draft) with `?type=` preselection, category-specific examples, optional templates
- Content list (search, type/status filters, list/grid, pagination), detail, edit, delete with confirmation
- Status lifecycle DRAFT→READY→SCHEDULED→DRAFT, DRAFT/READY→ARCHIVED, enforced in UI, server and database; PUBLISHED reserved
- Scheduling metadata in IST (planning only, no publishing)
- Month calendar with day selection and upcoming list
- Marketing preferences, Settings (app language, notification preference)
- Template foundation (7 seeded templates)
- AI-ready `MarketingGenerationRequest` structure (types + pure builder, no AI calls)
- Navigation: Dashboard, Create, Content, Calendar, My Business, Settings; Analytics coming soon

### Files created
- Routes: `app/dashboard/create/{page,create-flow}.tsx`, `app/dashboard/content/{page,loading,actions}.ts(x)`, `app/dashboard/content/[id]/{page,not-found,loading}.tsx`, `app/dashboard/content/[id]/edit/{page,edit-content-form}.tsx`, `app/dashboard/calendar/{page,loading}.tsx`, `app/dashboard/business/marketing/page.tsx`, `app/dashboard/settings/{page,settings-form,actions}.ts(x)`
- Components: `components/content/*` (12 components), `components/business/marketing-preference-form.tsx`
- Lib: `lib/config/{content,marketing,category-examples}.ts`, `lib/content/status.ts`, `lib/data/content.ts`, `lib/services/{content,errors}.ts`, `lib/validation/content.ts`, `lib/marketing/context.ts`, `lib/utils/datetime.ts`
- Database: 2 migrations, `supabase/tests/database/content.test.sql`
- Tests: `tests/unit/content.test.ts`, `tests/e2e/content.spec.ts`
- Docs: `docs/PHASE_2.md`

### Files modified
`app/dashboard/page.tsx` (rebuilt home), `app/dashboard/business/{page,actions}.ts(x)`, `lib/config/navigation.ts`, `lib/services/business.ts` (shared error mapping, profile notification field), `lib/i18n/messages/{en,mr,hi}.ts`, `services/ai/types.ts`, `types/database.ts`, `tests/unit/config-sync.test.ts`, `tests/e2e/{foundation.spec,helpers}.ts` (dashboard/Create are no longer placeholders; login helper waits for sign-in), `docs/ARCHITECTURE.md`, `CLAUDE.md`, `README.md`. Removed the Coming-soon placeholders for Create, Content, Calendar and Settings.

### Database migrations
- `20261118181657_content_workflow.sql`
- `20261118182058_content_items_business_owner_index.sql`

### Database tables
- `public.content_items` (new), `public.content_templates` (new)
- `public.businesses` + 6 marketing preference columns, unique `(id, owner_id)`
- `public.profiles` + `product_update_emails`

### RLS policies
- content_items: select/insert/update/delete own; insert/update also require the business to be owned by the user
- content_templates: select active for signed-in users; no write policies or privileges
- Lifecycle trigger `content_items_guard` (not executable via API)

### Environment variables
No changes.

### External integrations
None added. No AI, publishing, payment or messaging APIs.

### Tests performed
Lint, TypeScript, build: pass · Unit 38/38 · pgTAP 24/24 (Phase 1) + 31/31 (Phase 2) · Playwright 15/15 (7 Phase 2 + 8 Phase 1 regression) · advisors: no security findings.

### Known limitations
See docs/PHASE_2.md: no AI generation or publishing; simple search; partial Marathi/Hindi; no drag-and-drop calendar; English template text.

### Technical debt
- Redundant index `content_items_business_idx` (drop needed an approval prompt that could not be shown).
- Database tests still run remotely in development (no local Docker).

### Recommended next phase
Phase 3 — AI Content Engine (only when explicitly requested).

---

## PHASE 1 — FOUNDATION
**Status: COMPLETED** (2026-11-18). Details: [docs/PHASE_1.md](docs/PHASE_1.md).

### Completed features
- Email + password sign up, login, logout, session persistence (Supabase Auth + `@supabase/ssr`)
- Email-confirmation landing route (`/auth/confirm`, PKCE code and token-hash links)
- Protected routes (`proxy.ts` redirect + per-page checks in the data access layer)
- Profiles (auto-created on sign-up) and businesses (one per owner) with RLS
- 7-step onboarding with progress, validation, save-per-step and resume
- Dashboard shell: sidebar (desktop), bottom bar + "More" menu (phone), Coming soon sections
- Dashboard home: time-of-day greeting (IST), business summary, profile completion, quick-action placeholders, no fake metrics
- My Business: view and edit all business details and preferred language
- Localization foundation: English (complete), Marathi and Hindi (partial, English fallback)
- Design system components, loading / empty / error / confirmation states
- AI service boundary (types only, no provider, no API calls)

### Files created
- App: `app/layout.tsx`, `app/page.tsx`, `app/not-found.tsx`, `app/globals.css`, `app/(auth)/{layout,actions}.ts(x)`, `app/(auth)/login/page.tsx`, `app/(auth)/signup/page.tsx`, `app/auth/confirm/route.ts`, `app/auth/error/page.tsx`, `app/onboarding/{page,onboarding-wizard,actions,loading,error}.tsx`, `app/dashboard/{layout,page,loading,error}.tsx`, `app/dashboard/business/{page,actions}.ts(x)`, `app/dashboard/business/edit/page.tsx`, `app/dashboard/{create,content,calendar,analytics,settings}/page.tsx`
- `proxy.ts`
- Components: `components/ui/*` (button, input/select/textarea/checkbox/radio, card, dialog, toast, form-field, progress, spinner, states), `components/layout/*` (dashboard-nav, logo, page-header, coming-soon, route-error), `components/business/*` (business-fields, business-form), `components/forms/auth-form.tsx`, `components/providers.tsx`
- Lib: `lib/auth/{dal,errors}.ts`, `lib/supabase/{server,proxy,env}.ts`, `lib/services/business.ts`, `lib/validation/{fields,auth,business,business-values,result}.ts`, `lib/config/{categories,languages,navigation,site}.ts`, `lib/i18n/{index.ts,provider.tsx,messages/en.ts,messages/mr.ts,messages/hi.ts}`, `lib/utils/{cn,greeting,business}.ts`
- `services/ai/types.ts`, `types/database.ts`
- Supabase: `supabase/config.toml`, `supabase/migrations/*`, `supabase/tests/database/rls.test.sql`
- Tests: `tests/unit/*`, `tests/e2e/*`, `vitest.config.mts`, `playwright.config.ts`, `scripts/remote-db-test.mjs`
- Docs: `CLAUDE.md`, `PROJECT_PHASES.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/PHASE_1.md`, `.env.example`
- CI: `.github/workflows/ci.yml` (lint, typecheck, unit tests, build)

### Files modified / removed
- Replaced the earlier offline Vite shop-management prototype (stock/billing/udhaar). It remains in git history (commit `464b74c`).
- Removed the GitHub Pages deploy workflow (Next.js server rendering needs Vercel).

### Database migrations
- `20261118153724_profiles_and_businesses.sql`
- `20261118153745_lock_down_trigger_functions.sql`

### Database tables
- `public.profiles` — one per auth user (`user_id` unique → `auth.users`)
- `public.businesses` — `owner_id` → `auth.users`; unique per owner in Phase 1

### RLS policies
- profiles: select / insert / update own (`auth.uid() = user_id`); no delete (removed with the auth user)
- businesses: select / insert / update / delete own (`auth.uid() = owner_id`, `USING` + `WITH CHECK`)
- `anon` has no table privileges; trigger functions are not executable via the API

### Environment variables
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`. No server secrets.

### External integrations
- Supabase project `dukaan-sathi` (`vqlojnnhefjrozwttkgz`, ap-south-1 Mumbai). No AI, payment, messaging or social APIs.

### Tests performed
- ESLint, TypeScript, production build: pass
- Unit (Vitest): 18 pass — validation, config/DB sync, i18n, greeting, completion
- Database (pgTAP): 24 pass — the 8 required ownership cases plus profile, validation and trigger-function checks
- End-to-end (Playwright, phone viewport, real Supabase): 8 pass — redirects, login errors, sign-up validation, full onboarding, session persistence, edit, logout, resume onboarding, user A vs B isolation via the real API, anonymous refusal
- Security advisors: no findings

### Known limitations
- Email confirmation is turned off (2026-11-18) because the project has no custom SMTP yet; anyone can sign up with an address they don't own. Before public launch: add custom SMTP and turn "Confirm email" back on — see docs/PHASE_1.md.
- Logo upload deferred (`logo_url` column exists; storage not set up).
- Marathi and Hindi are partial translations.
- No password reset yet.
- Interface language for signed-out pages is English.

### Technical debt
- Database tests run remotely through the SQL API in development (no local Docker); `supabase test db` works where Docker is available.
- `types/database.ts` must be regenerated by hand after migrations (`npm run db:types`).

### Recommended next phase
Phase 2 — Core Dashboard & Content Workflow (completed 2026-11-19).
