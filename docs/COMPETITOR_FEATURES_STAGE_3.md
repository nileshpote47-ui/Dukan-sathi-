# Competitor features — stage 3: customers, order button, UPI QR, referral (2026-12-12)

Owner's request (2026-12-12): "ठीक आहे, पुढची स्टेज घे". The owner chose all four suggested features. Their decisions
(2026-12-12, each the recommended option unless noted):
- (a) The customer list is in **Lite and Pro**. Customers can be picked from the phone's contacts, with one consent tick.
- (b) The website order button goes on **every website at once**, with no switch.
- (c) The **UPI ID is saved in the profile**. The owner checks it by sending ₹1 from another phone.
- (d) The referral reward is **AI post credits**: **20 posts per referred shop that pays the ₹1,049 Lite setup, at most
  5 times a year**. The credits are for this month, or for next month when the payment falls in the last 10 days of
  the month.

Migrations `20261212141934_competitor_stage_3.sql` and `20261212145528_referral_fk_indexes.sql` (composite foreign-key
indexes the performance advisor asked for), applied to production on 2026-12-12 with the owner's yes ("Ho"). Marathi
words for approval: `docs/COMPETITOR_FEATURES_STAGE_3_MARATHI.md`. No AI, no new vendor and no new public key. Nothing
is sent by the app.

## 1. माझे ग्राहक + ग्राहकांना ऑफर पाठवा (customers and WhatsApp offers)
- **Pages:** `/dashboard/customers` (list) and `/dashboard/customers/send` (send). Both work in Lite and Pro and do not
  call `proOnly()`. `liteTabFor()` maps them to the Lite Home tab. In Pro they appear in the sidebar (`nav.customers`)
  and on My Dukaan under "ग्राहकांपर्यंत पोहोचा". Entry points: a card on Pro Home and the Lite home
  (`CustomersHomeCard`), and a row on Lite My Dukaan.
- **Data:** the existing `whatsapp_contacts` table (RLS by owner). It stores only customers who agreed, with
  `opt_in_source` and `opt_in_at`. There is no new table.
- **Pick from the phone:** `PickContacts` uses the Contact Picker API (`navigator.contacts.select`; Chrome on Android).
  - Numbers are cleaned by `pickedCustomers()` (`lib/customers/contacts.ts`): Indian mobiles only, first good number
    per contact, repeats dropped, at most `CUSTOMER_BATCH_MAX` (50) per save.
  - One consent tick ("these customers agreed to get offers from {business}") is required. The batch is saved by
    `addContactsAction` (`app/dashboard/accounts/actions.ts`) in this order: Zod `contactBatchSchema`, the owner's
    business from the server, `allowRequest('customers_save')` (30 per 10 min), then `addWhatsAppContacts()`.
  - That service upserts with `ignoreDuplicates`, so a customer who said no is **not** opted back in by being picked
    again.
  - Phones without the picker see a message and the existing one-by-one form. Adding one customer is now rate-limited
    too.
- **List:** customers who can get offers, then "नको म्हणाले" (opted out) kept apart, with no send button. The existing
  "संदेश बंद करा" action records a no.
- **Send an offer** (`OfferSender`):
  - The owner writes one message and may add ready lines built only from saved details: an offer line with the shop
    name, today's prices from `business_offerings.price_text` (`priceLines()`), and the open website link.
  - The stop line ("हे मेसेज नको असतील तर STOP…") is always added at the end (`offerText()`).
  - Each customer has a "पाठवा" button: a `wa.me/<number>?text=` link (`whatsAppSendLink()`) that opens the owner's own
    WhatsApp with the message ready. The owner presses send in WhatsApp.
  - "झालं" ticks and the draft are kept only on the owner's phone (`localStorage`, keyed by a fingerprint of the
    message, `messageKey()`). They reset when the message changes or on "पुन्हा सुरुवातीपासून".
  - A caution line warns: send only to people who said yes, and at most once or twice a week.
- **Not done:** no WhatsApp API, no bulk send and no credits.

## 2. Website "WhatsApp वर ऑर्डर करा"
- Every product or service on the public website (`components/site/shop-site.tsx`) has an order button:
  `orderLink()` (`lib/website/content.ts`) gives `wa.me/<shop WhatsApp, else phone>?text=` with "नमस्कार {shop}, मला
  {item} ऑर्डर करायचं आहे." in the website's language.
- With no number in the snapshot, there is no button. Nothing is ordered or paid through the website.
- It is drawn when the page is shown, so every published website has it at once. No snapshot or approval change.

## 3. UPI पेमेंट QR (ready pictures, fifth tool)
- `/dashboard/ready/upi`, a tile in the "तयार चित्रं" hub (Lite and Pro). `READY_TOOLS` now has 5 tools, and
  `ready.homeHelp` names the UPI QR.
- **UPI ID:** `businesses.upi_id`, with a database check `businesses_upi_id_format` (lower case, `name@bank`).
  - Saved by `saveUpiIdAction` (`app/dashboard/ready/actions.ts`) in this order: Zod `upiIdSchema` (`normalizeUpiId()`
    trims and lower-cases), the owner's business, `allowRequest('upi_save')` (20 per 10 min), then `saveUpiId()`
    (`lib/services/profile.ts`, filtered by owner).
  - The owner can change or remove it.
- **QR:** `upi://pay?pa=<id>&pn=<shop name in Latin letters>&cu=INR` (`upiPayLink()`, `lib/ready/upi.ts`). There is no
  amount: the customer's UPI app asks for it.
  - It is drawn in the owner's browser with the poster painter: `layoutUpiCard()` (`lib/ready/layouts.ts`), at the
    post and status sizes.
  - It can be shared or downloaded. `/dashboard/ready/upi/print` prints an A4 counter sheet (`UPI_PRINT_SIZE`).
- **Check first:** the page asks the owner to scan from another phone and send ₹1, and to check that their bank name
  shows and the ₹1 arrives. The app never takes, holds or checks payments.

## 4. मित्र दुकानदाराला सांगा (referral)
- **Page:** `/dashboard/refer` (Lite and Pro; Pro sidebar `nav.refer`, My Dukaan "दुकान आणि प्लॅन", Lite My Dukaan
  row). It shows:
  - the rules, read from the database (price from `billing_products`);
  - the shop's code (6 characters, no 0/O/1/I) and link, with a WhatsApp share and a copy button;
  - counts: joined, paid, rewards this year (x of max) and free posts this year;
  - the "who told you" form while the shop can still claim.
- **Link:** `/r/<code>` (`app/r/[code]/route.ts`, added to `PUBLIC_ROUTES`).
  - Signed out: it keeps the code in an httpOnly cookie `ds_ref` (lax, 30 days) and opens sign-up.
  - Signed in: it claims the code at once and opens the refer page.
  - The cookie is claimed by `claimReferralFromCookie()` (`lib/services/referral.ts`) when onboarding or the Lite
    profile finishes, and just before a `lite-setup` order is created. It never blocks those steps.
- **Typed code:** `claimReferralAction` runs, in this order: Zod, the onboarded business, then
  `allowRequest('referral_claim')` (10 per 10 min).
- **Database:**
  - `referral_rules`: one row (20 credits, 5 per year, last 10 days, feature `ai_text_generation`). Owners cannot read
    it directly.
  - `referral_codes`: made by `referral_my_code()`; owners may read their own.
  - `referrals`: one per referred shop. Status is PENDING, REWARDED or OVER_LIMIT. Both shops can read it. Only the
    security definer functions write it.
  - `referral_claim(p_code)` returns `claimed`, `already`, `own`, `invalid`, `too_late` (the shop already paid
    `lite-setup`) or `no_shop`. `referral_summary()` feeds the page.
- **Reward:** only on a signed `order.paid` for `lite-setup`, inside `billing_apply_order_event()`, which calls the
  internal `referral_reward()`.
  - Under the yearly limit (India-time calendar year), it adds a `usage_ledger` BONUS row (reference `referral`) for
    the referrer's period: this month, or next month in its last 10 days. Over the limit, it marks OVER_LIMIT with no
    credits.
  - The call is wrapped so a referral error can never fail the payment (`referral: 'error'` in the result).
  - `billing_settle_trial()` keeps referral bonus credits when a trial ends.
  - Self-referral is refused (own code, same owner). One referral per referred shop, and none after its setup is paid.
- **Rule change:** this is an owner-approved exception to "credits change only via billing". CLAUDE.md lists it.

## Tests
- **Unit:** `tests/unit/competitor-stage-3.test.ts` (21 tests).
  - Covers picked contacts, the picker check, the batch schema, offer text and links, price lines, and the words in 3
    languages.
  - Also covers the order link, UPI normalize, schema, pay link and layout in frame, `READY_TOOLS`, referral code,
    schema and link, `PUBLIC_ROUTES`, outcomes, and nav/Lite tabs.
  - Stage 2's tool test now expects 5 tools. `i18n-keys.test.ts` adds `upi`. Full run: 35 files, 587 tests.
- **pgTAP:** `supabase/tests/database/competitor_stage_3.test.sql` (53). Covers the UPI check, RLS and grants,
  codes, claim outcomes, the reward and its month rule, the yearly limit, the paying shop getting nothing itself,
  and the trial keeping the bonus.
  - Dry run on production inside one transaction that was rolled back: 53/53. Afterwards no table, column or test user
    was left (checked with SQL).
- **E2E:** `tests/e2e/competitor-stage-3.spec.ts` (7).
  - Pro: 5 passed and 2 skipped. The UPI and referral tests skip until the migration is applied, because local e2e
    uses the production database.
  - Lite: stage 3, stage 2, lite and setup journey give 18 passed and 2 skipped.
  - Regressions on Pro (stages 1 and 2, setup journey, stage E, experience, hardening): 29 passed and 1 skipped (the
    paid webhook test, as expected). `publishing.spec.ts` skips without a temporary Premium plan (`E2E_PLAN=premium`).
- **Phone check** at 360 px in Marathi, Hindi and English, Lite and Pro, before the migration: no axe violations and no
  sideways scrolling on the new screens.
  - Found and fixed: Marathi "अॅप" drew broken in the font, so the new words use "ॲप". The Home ready card now names
    the UPI QR.
- **Clean-up:** test data removed (checked with SQL: no e2e shops, contacts or test websites left). No real shop was
  touched.
- **After the migration (2026-12-12):**
  - Types checked against the real database column for column. The CLI has no token here, and the hand-added types in
    `types/database.ts` match.
  - Advisors: security shows only the known kinds (`referral_rules` has RLS and no policy, like the other internal
    tables; the three `referral_*` functions are callable by signed-in users on purpose; none by anonymous visitors).
    Performance asked for 3 composite foreign-key indexes, added in `20261212145528_referral_fk_indexes.sql`.
  - pgTAP on the real database, rolled back each time: stage 3 53/53, stage E payments 43/43 and the free trial 22/22
    (both changed functions are covered). Nothing was left behind (checked with SQL).
  - E2E: stage 3 7/7 on Pro and 7/7 with Lite on, including UPI and referral.
  - Phone check of the saved UPI and print screens: Lite Marathi and Pro Hindi and English. No axe violations, no
    sideways scrolling. The only notes are the two known Pro My Dukaan items.
  - Test data removed (checked with SQL).
- **Deployed (2026-12-12):** with the owner's "Ho", main moved from `d89a71e` to `c9f2f17`. The Vercel production
  deployment is READY on dukaansathi.co.in.
  - Production check with Lite on: stage 3 e2e 7/7 on dukaansathi.co.in, including customers, offers, the website
    order button, UPI and referral.
  - Stages 1 and 2: 9 passed and 1 expected skip (the trial is Pro only).
  - No runtime errors since the deploy.
  - Test data removed, checked with SQL: no e2e shops, contacts, codes, referrals, test websites or ledger rows, and
    no shop with a UPI ID. No real shop was touched.
  - My mistake: `lite.spec.ts` was started against production as well. It needs a mock-AI server, so its first test
    pressed "लिहायला मदत करा" and made one real AI text call for the test shop, then failed as expected. No real
    shop was touched. `tests/e2e/README.md` now says which suites must not run against the deployed site.
