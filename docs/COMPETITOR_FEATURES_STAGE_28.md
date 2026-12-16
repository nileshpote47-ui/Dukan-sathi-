# Competitor features stage 28 — "शेवटची भेट" (a customer's last visit)

**Status: deployed to production 2026-12-16 (release `9c96134`).** From the owner's report "DukaanSathi + Synqora: अंतिम
अहवाल" (P2, feature 16 "ग्राहक यादी (वाढदिवस, शेवटची भेट)": birthdays were built in stage 4, the last visit was
missing), the owner's choice "ग्राहकाची शेवटची भेट" (2026-12-16). Built on the owner's standing "dont ask me do on
your own"; the decisions below can be changed on the owner's word.

## What changed

On **"माझे ग्राहक"** (`/dashboard/customers`, Lite and Pro, every plan):

- Each customer shows **"शेवटची भेट: आज / काल / 45 दिवसांपूर्वी (१ नोव्हें, २०२६)"** when the owner has noted a
  visit, and the badge **"बरेच दिवस आले नाहीत"** when it was 30 or more days ago.
- A **"आज आले"** button next to "संदेश बंद करा" notes today's visit with one tap ("आजची भेट नोंदवली."). It is
  hidden once today's visit is noted.
- The edit form ("नाव, गट, वाढदिवस किंवा शेवटची भेट बदला") has a **"दुकानात शेवटचे कधी आले"** date field
  (2020 until today) and **"तारीख काढा"**.
- A short tip above the list: "ग्राहक दुकानात आले की “आज आले” दाबा. मग बरेच दिवस कोण आले नाही ते दिसेल."
- When customers who still want messages have not come for 30+ days, a **banner** says "{n} ग्राहक 30 किंवा
  जास्त दिवस आले नाहीत. ऑफर पाठवून त्यांना परत बोलवा." and opens the new **chip "30+ दिवस न आलेले (n)"** next to
  the group chips. On that chip the page explains who is there and offers **"त्यांना ऑफर पाठवा (n)"**, which opens
  the offer page already on the same chip.

The same **"30+ दिवस न आलेले"** chip is on every "send to my customers" list (`CustomerSendList`): offer, festival
offer, WhatsApp item list and review ask. Sending stays one customer at a time from the owner's own WhatsApp through
`wa.me`, with the stop line, only to customers who still want messages.

The **customer file** (stage 22) gains a "शेवटची भेट" column after the birthday (YYYY-MM-DD). A picked file's last
visit is read in the owner's browser for new customers only: `2026-12-16` or Indian day-first `16-12-2026`
(`/` and `.` too); a wrong or future day is left out and counted in a note ("… शेवटच्या भेटीशिवाय जोडले जातील").

The **Privacy Policy** names the new detail: "the day they last came to your shop (only the date, nothing else about
the visit)" (`legalUpdated` 2026-12-16).

## Decisions taken (owner can change any of them)

- **30 days** is "बरेच दिवस" (`CUSTOMER_AWAY_DAYS`). One number for every shop; it can become a setting later.
- **Only a date**, the India-time day: no time, no count of visits, nothing about what was bought. The newest note
  replaces the old one (a visit history would need a new table and was not asked for).
- **A customer with no noted visit is never "away"**: the app cannot know, and the help line on the chip says so.
- **Visits can be noted for customers who said no to messages.** The visit is the owner's own shop record, not a
  message; such customers still get no send button. The chip counts every customer away; the banner and the "send"
  button count only those who still want messages.
- **No day after today, nothing before 2020** (a typing slip), checked in the browser, by Zod on the server and by
  the database.
- **The file never changes customers already in the list** (stage 22's rule): their last visit is changed on the
  page.
- **Not sent anywhere**: not in any message, not to Synqora (the intake never reads the customer list; unit test),
  no AI, no credits.

## Code

- Migration `supabase/migrations/20261216043104_customer_last_visit.sql` (applied to production): nullable
  `whatsapp_contacts.last_visit_on date`, check `>= 2020-01-01`, trigger `whatsapp_contacts_last_visit_guard`
  (refuses a day after India-time today; execute revoked from public, anon and authenticated). The table's owner RLS
  is unchanged.
- `lib/customers/visits.ts` (new, pure): `isValidVisitDay()`, `daysSinceVisit()`, `isAway()`, `visitLabel()`,
  `visitDayFromFile()`.
- `lib/config/customers.ts`: `CUSTOMER_AWAY_DAYS = 30`, `LAST_VISIT_EARLIEST = '2020-01-01'` (mirrors the check).
- `lib/customers/groups.ts`: the `away` filter (`?away=1`, `AWAY_PARAM`) next to groups and "no group".
- `lib/validation/publishing.ts`: `lastVisit` in `contactUpdateSchema` and `contactImportSchema` (empty = remove).
- `lib/services/publishing.ts`: `markWhatsAppContactVisit()` (today, the owner's own customer only); update and
  import write `last_visit_on`.
- `app/dashboard/accounts/actions.ts`: `markVisitAction()` (`customer_visit` rate limit: 200 in 10 minutes).
- UI: `app/dashboard/customers/page.tsx`, `components/publishing/contact-actions.tsx` ("आज आले", only on the
  customers page), `components/customers/contact-edit.tsx`, `components/customers/send-list.tsx`, the four send
  pages (offer, festival offer, item list, review ask), `components/customers/customer-file-import.tsx`.
- CSV: `lib/customers/customer-file.ts` (column `lastVisit`, header names in three languages),
  `app/dashboard/customers/file/download/route.ts`.
- `lib/utils/datetime.ts`: `formatDayKeyWithYear()`.
- Words: 19 new keys and 3 changed in en/mr/hi.

## Tests

- Unit `tests/unit/competitor-stage-28.test.ts` (15): valid days, whole calendar days and "away", labels, the
  database mirror (earliest day, no day after today, owners-only rows), the `?away=1` filter, every send list works it
  out on the server, validation, "आज आले" (India-time today, the owner's own customer, rate limit), CSV both ways
  (column, header names, YYYY-MM-DD and day-first, new customers only), never sent to Synqora, the privacy line, every
  word in three languages. Stage 21 and 22 unit tests follow the new column and wording.
- pgTAP `supabase/tests/database/customer_last_visit.test.sql` (14): column (date, nullable, empty for old customers), the
  guard trigger and its grants, today and an earlier day accepted, tomorrow, 2019 and a new customer with a future day
  refused, a day removed, another owner cannot read or change the day.
- e2e `tests/e2e/competitor-stage-28.spec.ts` (5): visit lines, banner, chip, "send them an offer" link and "आज आले";
  the edit form (future day refused, a day saved, removed); the offer page on the chip; the CSV download and import
  with a last visit; another owner cannot read or change a visit. Stage 4, 21 and 22 e2e follow the new wording and
  column.

## Checks (2026-12-16)

lint, typecheck, unit 951/951 (59 files), build pass; pgTAP 14/14 on production (rolled back); advisors: nothing new;
e2e on a local Pro server stage 28 5/5 + stages 21, 22, 4, 23 21/21 + stages 20, 27, 3, 5 14/14; on a local Lite server
(with the festival test day) stage 28 5/5 + stage 22 6/6 + stage 5 2/2 (the festival-day journey); phone 360 px in
Marathi (customers page with the visit lines, "आज आले", banner and chip; the edit form's date field; the chip on the
customers page and the offer page; the toast after "आज आले"): no sideways scrolling.

Words: [COMPETITOR_FEATURES_STAGE_28_MARATHI.md](COMPETITOR_FEATURES_STAGE_28_MARATHI.md) (19 new, 3 changed).

## Production (2026-12-16)

Health shows release `9c96134`; `/dashboard/customers` sends visitors to sign in (307); e2e stage 28 against
`https://dukaansathi.co.in` (Lite on) 5/5; no new runtime errors since the release (only the older `url.parse()`
notice on the daily post reminder route, from before it); no test shops, customers, setup rows or offerings left, the
test accounts' language is back to English and no visit day is stored for any shop (checked with SQL; no real shop
touched).
