# Competitor features stage 30 — "परत या मेसेज" (come back message)

**Status: deployed to production 2026-12-16 (release `7496dba`; production e2e stages 30 + 28 7/7).** From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P3,
feature 19 "30 ते 60 दिवस न आलेल्यांना \"परत या\"": stage 28 already showed the customers who stayed away and let the
owner send them the general offer, but there was no ready "come back" message), the owner's choice of all four
next items ("a b c d", 2026-12-16). Built on the owner's standing "dont ask me do on your own"; the decisions below
can be changed on the owner's word.

## What changed

- A new page **"परत या मेसेज"** (`/dashboard/customers/comeback`, Lite and Pro, every plan). It lists the customers
  who **still want messages** and whose last noted visit (stage 28) was **30 or more days ago**, the shortest time
  away first (they are the likeliest to come back; this puts the report's "30 ते 60 दिवस" customers on top). Each
  row shows the name, the number and, for the owner only, "45 दिवस आले नाहीत".
- **The message** (in the shop's post language, the same as every other customer message):
  "नमस्कार {name}! बऱ्याच दिवसांत आपली भेट झाली नाही. एकदा दुकानात नक्की या, आम्ही तुमची वाट पाहतो आहोत." —
  then the owner's **own optional line** word for word ("ऑफर किंवा नवीन माल (एक ओळ)", up to 120 letters, spaces
  tidied), then "— {shop name}", then the stop line. A customer saved without a name (or under a number) is greeted
  "नमस्कार!". The preview shows exactly what goes out.
- **"पाठवा"** opens the owner's own WhatsApp (`wa.me`) with that customer's message, one customer at a time; the
  owner presses Send there. Group chips (stage 21) show one group at a time. "पाठवलं" ticks and the owner's line stay
  on this phone only (`ds-comeback-line`, `ds-comeback-sent`, removed on Log out).
- **"माझे ग्राहक"**: on the "30+ दिवस न आलेले" chip the first button is now **"परत या मेसेज पाठवा (n)"**; "त्यांना ऑफर
  पाठवा (n)" stays below it.
- The shared send list (`CustomerSendList`) can now give each customer their own message and a short note for the
  owner; its "30+ दिवस न आलेले" chip is hidden when everyone on the list is away (it would equal "सगळे").

## Decisions taken (owner can change any of them)

- **The number of days and the date are never in the message** (the stage 28 rule): customers get a warm "we have
  not seen you for a while", not "you have not come for 45 days".
- **No offer is invented**: without the owner's line the message only invites the customer back.
- **30 days** (`CUSTOMER_AWAY_DAYS`, as in stage 28); everyone from 30 days up is listed, shortest first, rather
  than cutting at 60 days: the owner decides who to send to.
- **Only customers who still want messages**; customers who said no are never listed.
- No Home card (Home already has many cards); the page is reached from "माझे ग्राहक".

## What it does not do

No migration and no server write: the page reads the owner's own customers on the server (`requireOnboardedBusiness()`,
`listWhatsAppContacts()`), nothing is stored or sent by the app, no WhatsApp API, no AI, no credits, nothing to
Synqora.

## Files

- `lib/config/customers.ts` — `COMEBACK_PATH`, `COMEBACK_LINE_MAX`.
- `lib/customers/comeback.ts` — `comebackCustomers()`, `greetingName()`, `comebackGreeting()`, `cleanComebackLine()`,
  `comebackMessage()` (pure).
- `app/dashboard/customers/comeback/page.tsx`, `components/customers/comeback-sender.tsx`.
- `components/customers/send-list.tsx` — per-customer `message` and `note`; away chip hidden when everyone is away.
- `app/dashboard/customers/page.tsx` — the button on the away chip.
- `lib/drafts/store.ts` — `ds-comeback-` in `LOG_OUT_PREFIXES`.
- Words `comeback.*` (en, mr, hi): [COMPETITOR_FEATURES_STAGE_30_MARATHI.md](COMPETITOR_FEATURES_STAGE_30_MARATHI.md).

## Checks (2026-12-16)

- lint, typecheck, build pass; unit 979/979; `tests/unit/competitor-stage-30.test.ts` 11/11 (who is listed, the order, the
  name rule, the message with and without the owner's line, no days/date/offer in the ready words in any language,
  the stop line, the wiring and the Log out keys).
- e2e on a local Pro server: `competitor-stage-30` 2/2; the stages sharing the send list again: 3, 20, 21, 23, 28, 29
  (31 passed).
- Phone 360 px in Marathi: "माझे ग्राहक" away chip and the new page.
