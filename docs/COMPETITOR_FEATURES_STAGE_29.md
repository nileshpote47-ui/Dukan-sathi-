# Competitor features stage 29 — "शेतकरी आणि पिकं" (farmers' crops and crop reminders)

**Status: deployed to production 2026-12-16 (release `1de5a48`).** From the owner's report "DukaanSathi + Synqora: अंतिम
अहवाल" (P2, features 26 "शेतकरी यादी" and 27 "पीक reminder"), the owner's choice "शेतकरी यादी + पीक reminder"
(2026-12-16). Built on the owner's standing "dont ask me do on your own"; the decisions below can be changed on the
owner's word.

## What changed

A new page **"शेतकरी आणि पिकं"** (`/dashboard/customers/crops`, Lite and Pro, every plan), opened from a card on
"माझे ग्राहक":

- **"पीक नोंदवा"**: the owner picks one of their customers, a crop from a fixed list of 25 (कापूस, सोयाबीन, तूर, ऊस,
  कांदा … हळद, "इतर पीक") and the sowing or planting day (for an orchard, the bahar or pruning day). Each customer
  row on "माझे ग्राहक" shows the crops ("कापूस: लागवडीपासून 45 दिवस (१ नोव्हें, २०२६)") and **"+ पीक जोडा"**,
  which opens this form on that customer.
- **"माझा पीक reminder आराखडा"** (`/dashboard/customers/crops/plan`): the shop's own plan. For each crop the owner
  writes after how many days from sowing (1–365) which line goes to the farmer, in their own words ("खत आणि
  फवारणीचा माल आला आहे. दुकानात या."). The page shows how the farmer gets it, and each reminder can be changed or
  removed.
- **"आज पाठवायचे reminder"**: on the right day each farmer's reminder is ready: "नमस्कार रमेश! तुमच्या कापूस पिकाच्या
  लागवडीला आज 45 दिवस झाले. {the owner's line} — {shop}" and the stop line. **"पाठवा"** opens the owner's own
  WhatsApp with it (`wa.me`); the owner presses send there. A reminder not sent on its day stays for 3 more days,
  marked "2 दिवस उशीर". "पाठवलं" ticks are kept on the phone only.
- **"पुढच्या 7 दिवसांत"** lists the reminders coming up (read only).
- **"शेतकरी (n)"** lists every customer with a crop, with "काढा" for each crop. Customers who said no to messages show
  "मेसेज नको म्हणाले: reminder जाणार नाही".
- **Home** (Lite and Pro) shows **"आज शेतकऱ्यांना पिकाचा reminder"** with the farmers' names on a day with
  reminders, and the "माझे ग्राहक" card says "आज {n} reminder पाठवायचे आहेत".

Shops of the farm kinds (agri inputs, nursery, farm equipment) always see the card and the "+ पीक जोडा" links; other
shops see them once they have noted a crop or written a reminder (the page itself is open to every shop).

The **Privacy Policy** names the new detail: "For farm shops, only if you note them: the crops a customer grows and
the day each was sown or planted (no field, area, yield or money), and your own crop reminder lines."

## Decisions taken (owner can change any of them)

- **Farmers are the shop's customers** ("माझे ग्राहक"), not a second list: one list, one consent, one stop rule.
- **Only a crop and a day.** No field, area, variety, yield, money or location. A fixed list of 25 crops common in
  Maharashtra plus "इतर पीक" (no free text, so nothing personal ends up there).
- **Up to 5 crops per customer**, sowing days from 2020 until today (checked in the browser, by Zod and by the
  database). A noted crop is never changed, only removed and noted again (owners have no UPDATE on it).
- **The app gives no farming advice.** The plan starts empty; every line is the owner's own words (one line, 3–200
  letters). The message frame only says how many days it has been. The page says so ("DukaanSathi स्वतःचा शेती
  सल्ला देत नाही.").
- **Up to 12 reminders per crop**, days 1–365, one reminder per crop and day.
- **Due on the day, kept 3 more days** if not sent (`CROP_REMINDER_LATE_DAYS`), then gone; the next 7 days are shown
  (`CROP_UPCOMING_DAYS`). India-time days.
- **Only customers who still want messages** get a reminder; sending is one at a time from the owner's own WhatsApp
  through `wa.me`, with the stop line. The app sends nothing itself and keeps no record of what was sent (ticks on
  the phone only, removed on Log out).
- **Rate limits**: 120 crop changes and 60 plan changes per 10 minutes per owner.
- **Not sent anywhere**: not to Synqora (the intake never reads customers or crops; unit test), no AI, no credits.
- **The customer file (CSV) is unchanged** for now: crops are not in the download or the import. A possible follow-up.

## Code

- Migration `supabase/migrations/20261216052511_customer_crops.sql` (applied to production):
  - unique `whatsapp_contacts (id, owner_id)` for the composite foreign key;
  - `customer_crops` (contact, crop from the list, `sown_on >= 2020-01-01`, unique per contact/crop/day; foreign key
    `(contact_id, owner_id)` → `whatsapp_contacts` on delete cascade; trigger `customer_crops_guard` refuses a day
    after India-time today; statement trigger `customer_crops_limit` allows 5 per customer);
  - `crop_reminder_steps` (business, crop, `day_after` 1–365, one tidy line of 3–200 letters, unique per
    business/crop/day; foreign key → `businesses` on delete cascade; statement triggers allow 12 per crop);
  - owner RLS per operation (insert/update also check the business is the owner's), `revoke all` from anon and
    authenticated, then select/insert/delete on crops and select/insert/update/delete on reminders; trigger functions
    not executable by anyone.
- `lib/config/crops.ts`: `CROP_KINDS` and the limits (mirrors the checks; config-sync test).
- `lib/customers/crops.ts` (pure): `isFarmShop()`, `isValidSowingDay()`, `daysSinceSowing()`, `addDays()`,
  `cleanStepLine()`, `dueReminders()`, `upcomingReminders()`, `reminderKey()`, `cropReminderMessage()`.
- `lib/validation/crops.ts`, `lib/services/crops.ts` (owner's own rows; friendly errors), `lib/data/crops.ts`,
  `app/dashboard/customers/crops/actions.ts` (`customer_crop` / `crop_plan` rate limits).
- UI: `app/dashboard/customers/crops/page.tsx`, `app/dashboard/customers/crops/plan/page.tsx`,
  `components/customers/crop-forms.tsx`, `components/customers/crop-reminders.tsx`,
  `components/customers/crop-reminders-home-card.tsx`, `app/dashboard/customers/page.tsx`, Home (`app/dashboard/page.tsx`,
  `components/lite/lite-home.tsx`).
- `lib/drafts/store.ts`: `ds-crop-sent` removed on Log out. `app/privacy/page.tsx`: the privacy line.
- `types/database.ts`: the two tables. Words: 105 new keys in en/mr/hi.

## Tests

- Unit `tests/unit/competitor-stage-29.test.ts` (16): sowing days, whole calendar days, tidy lines, validation like
  the database, due (today and up to 3 days late) and upcoming reminders, the message in three languages (the owner's
  line word for word, no name when it is a number, no crop name for "इतर पीक", no advice words in the frame), the
  database mirror, actions (session, validation, rate limits), only customers who still want messages, farm shops and
  Home, never to Synqora, the privacy line, every word in three languages with the same placeholders.
  `tests/unit/config-sync.test.ts` checks the crop lists and limits against the migration.
- pgTAP `supabase/tests/database/customer_crops.test.sql` (32): RLS and grants, anon reads nothing, trigger functions
  closed, today/earlier accepted, a future day, 2019 and an unknown crop refused, repeats refused, another shop's
  customer and another owner's name refused, 5 crops per customer and 12 reminders per crop, day 1–365, one line,
  update of a reminder, another owner cannot read, change or delete, cascades when a customer or a shop is removed.
- e2e `tests/e2e/competitor-stage-29.spec.ts` (5): the plan (a wrong day and a repeat refused, the preview, a change);
  crops per farmer from "+ पीक जोडा" (a future day and a repeat refused, "said no" kept apart); today's reminder as a
  `wa.me` link with the exact message and stop line, the "पाठवलं" tick after reload, the next days, 3 days late and
  gone after; the Home card and another owner seeing and changing nothing; a grocery shop without crops sees no card;
  removing a crop and a reminder.

## Checks (2026-12-16)

lint, typecheck, unit 968/968 (60 files), build pass; pgTAP 32/32 on production (rolled back) and the global table
grant checks 4/4; advisors: nothing new; e2e on a local Pro server stage 29 5/5 + stages 28, 21, 22, 4 22/22 +
stages 20, 23, 27, 3, 5 18/18 (2 festival-day tests skipped without a test day); on a local Lite server (with the
festival test day) stages 29, 28, 3, 4, 5 24 passed (stage 5's Pro-only first test skipped, as before); phone 360 px in Marathi (crops page with a due reminder, the next days
and the farmers list; the plan page with the preview; "माझे ग्राहक" with the card and crop lines; the Home card): no
sideways scrolling.

Words: [COMPETITOR_FEATURES_STAGE_29_MARATHI.md](COMPETITOR_FEATURES_STAGE_29_MARATHI.md) (105 new).

## Production (2026-12-16)

Health shows release `1de5a48`; `/dashboard/customers/crops` and `/dashboard/customers/crops/plan` send visitors to
sign in (307); e2e stage 29 against `https://dukaansathi.co.in` (Lite on) 5/5; no runtime errors in the hour after the
release; no test shops, customers, crops, reminders, setup rows or offerings left, the test accounts' language is back
to English, and no crop or reminder is stored for any shop (checked with SQL; no real shop touched).
