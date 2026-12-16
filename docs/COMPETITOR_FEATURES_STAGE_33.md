# Competitor features stage 33 — the QR join page: customers add themselves

**Status: deployed to production 2026-12-16 (release `7d1eb12`; production e2e stages 33 + 4 + 24 13/13, test data cleaned up, no runtime errors).** The owner's request (2026-12-16, verbatim): "qr varun
grahak joda madhe jyaveles coustomer qr scan karun whtsapp la massage karto mala tumchya offers pathva tya veles
coustomer apoaap grahak list madhe jodla gela pahije" — when a customer scans the "join for offers" QR and asks for
offers, they must land in the customer list by themselves. Built on the owner's standing "dont ask me do on your
own"; the decisions below can be changed on the owner's word.

## Why it is a page and not the WhatsApp message

The stage 4 QR opened WhatsApp with a ready message to the shop's number. That message goes to the owner's own
WhatsApp on their phone; DukaanSathi never sees it (there is no WhatsApp Business API, no approved number and the
Meta app is not Live), so the app cannot add that customer by itself. Reading the owner's WhatsApp is impossible
and would not be allowed. So the QR now opens a small page of the shop on DukaanSathi, where the customer gives the
number themselves and taps "yes" — the same consent, and the app can save it at once.

## What changed

- **The QR** (join tool, QR stand, A4 print) now opens `https://dukaansathi.co.in/j/<code>`: one random 8-letter
  code per shop (letters and digits without 0/O and 1/I), made the first time the owner opens the tool. The help
  line on the picture says "scan and give your number".
- **The customer's page** (`/j/<code>`, works signed out, not in search engines): the shop name, place, "Get offers
  and news from this shop on WhatsApp", a box for their WhatsApp number (10-digit Indian mobile, with or without
  0/+91), an optional name, and one big button **"हो, मला ऑफर पाठवा"**, with the consent line under it (only this
  shop's list, offers from the shop's own WhatsApp, STOP any time). In the shop's post language, else the owner's
  app language (the same as the QR picture). After joining: "Thank you! You are on the list" and an optional
  "Say hello on WhatsApp" button (wa.me to the shop with the old ready message), so the owner also sees the number
  in WhatsApp.
- **"माझे ग्राहक"**: the customer appears at once, marked **"QR स्कॅन करून स्वतः जोडले"** (`opt_in_source =
  'qr_join'`), and can be sent offers, wishes and the rest like any other customer.
- **The owner's join tool**: "How it works" (3 steps), "Joined through this QR so far: n", "Open My customers",
  "See the page your customers see", a note that an old printed QR still works (customers must then be added by
  hand), and **"Make a new QR"** (asks again; the old QR then shows "This QR no longer works — ask the shop for their
  new QR").
- "माझे ग्राहक" → "Get more customers" now says customers are added by themselves.
- Privacy page: a line on customers who join from the QR (their number, optional name and that they joined this way;
  limits counted only as keyed hashes).

## Safety

- Only the DukaanSathi server can add a QR customer: `customer_join()` needs the server secret; owners and browsers
  can never write `qr_join` (trigger `whatsapp_contacts_qr_join_guard`; owner forms list only the other sources).
- Before saving, the server counts limits through `auth_rate_hit()` with keyed hashes only (never a number, address
  or code): 20 per network address per 10 minutes, 100 per day; 3 per number per hour; 200 per shop per day. If the
  limits cannot be checked, nothing is saved ("try again later").
- A hidden field catches scripts (answered as if joined; nothing saved).
- Only a number new to that shop is added. A customer already in the list is never changed; a customer who said
  "no" is never opted back in; the answer is the same in every case, so the page tells nobody who is on a list.
- The list never goes past 500 customers ("This shop's list is full for now").
- The page shows only what the printed QR already shows (name, place, WhatsApp/phone) and only for shops that
  finished their profile. Nothing about the customer is logged.
- Nothing is sent to the customer by the app; no AI, no credits, nothing to Synqora.

## Decisions taken (owner can change any of them)

- A typed number instead of WhatsApp sign-in or an OTP: no SMS cost, no WhatsApp API, works on any phone. A wrong
  number only adds a customer who never gets a message they asked for; the owner sees "QR स्कॅन करून स्वतः जोडले"
  and the optional hello confirms real customers.
- One code per shop, no expiry; "Make a new QR" only when a QR leaked online.
- Old printed QRs (WhatsApp straight away) keep working, with the old manual way.

## Code

- Migration `supabase/migrations/20261216152510_qr_join.sql` (applied to production): `qr_join` source, guard
  trigger, `shop_join_links` (RLS: owners read their own; no direct writes), `join_link_my_code(p_new)`,
  `public_join_shop(p_code)`, `customer_join(p_secret, p_code, p_phone, p_name)`. Follow-up
  `20261216153734_qr_join_language.sql` (applied): the page language falls back to the owner's app language.
  pgTAP `supabase/tests/database/qr_join.test.sql` 35/35 on production (rolled back).
- Config `lib/config/join.ts`, `JOIN_LIMITS` and `join_link_new` (`lib/config/rate-limits.ts`), `OWNER_OPT_IN_SOURCES`
  (`lib/config/publishing.ts`), `/j` in `PUBLIC_ROUTES`.
- Data `lib/data/join.ts`; limits `lib/customers/join-limits.ts`; validation `lib/validation/join.ts`; service
  `lib/services/join.ts`; actions `app/j/[code]/actions.ts`, `app/dashboard/ready/join/actions.ts`.
- Pages `app/j/[code]/page.tsx` (+ `components/join/join-form.tsx`), `app/dashboard/ready/join/page.tsx`
  (+ `components/ready/join-new-qr.tsx`); the QR stand and both print pages pass the join page address.
- Words: [COMPETITOR_FEATURES_STAGE_33_MARATHI.md](COMPETITOR_FEATURES_STAGE_33_MARATHI.md) (35 new, 3 changed).

## Checks (2026-12-16)

- lint, typecheck, build pass; unit 1029/1029 (stage 33 test 13/13; config-sync checks the new source list).
- e2e on a local server (production database, test users only): Pro stages 33 + 4 + 24 13/13; Lite stages 33 + 4 + 24
  13/13, stages 3 + 22 + 27 + hardening 23/23.
- Phone check 360 px in Marathi: the customer's page (empty, wrong number, joined) and the owner's tool.
- Security advisors: only the intended findings (the join page functions callable signed out, like other public and
  secret-gated functions).
