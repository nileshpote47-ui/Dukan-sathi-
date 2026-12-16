# Competitor features stage 27 — "आमची हमी" (Our promise) page

**Status: deployed to production 2026-12-15 (release `987e434`).** From the owner's report "DukaanSathi + Synqora: अंतिम
अहवाल" (P1 plan, feature 33 "ग्राहकांचा data दुकानाचाच, commission नाही, ही हमी — P1 बनवायचं (website वर)"; the
week-4 plan calls it "हमी पान (33)"), the owner's choice "अहवालातलं पुढचं P1 काम (शिफारस)" after stage 25. Built on
the owner's standing "dont ask me do on your own"; the decisions below can be changed on the owner's word.

## What changed

A new public page **"आमची हमी" / "Our promise" / "हमारा वादा"** at `https://dukaansathi.co.in/promise`, in the
reader's language (like About), with five short sections:

1. **तुमचे ग्राहक तुमचेच** — only the owner sees their customer list in the app; never sold, never used for ads,
   never shown to another shop; the whole list downloads as an Excel / CSV file at any time on every plan; any
   customer can be removed; a customer marked "संदेश बंद करा" gets no send button and nothing from the app; the
   business study (Synqora) never gets customers or their numbers.
2. **तुमच्या विक्रीवर कमिशन नाही** — no commission on sales; the owner pays only the plan or setup at the price on
   the Pricing page; the website's order button opens WhatsApp with the shop's own number; UPI QR money goes straight
   to the shop's own UPI ID and the app never takes, holds or checks it.
3. **आमच्या नंबरवरून तुमच्या ग्राहकांना कधीच संदेश जात नाही** — messages go only from the shop's own WhatsApp
   (the phone, one at a time, or the WhatsApp Business number the owner connects), only when the owner sends or
   schedules them, only to customers who said yes; Dukaan Sathi has no WhatsApp number of its own that messages
   customers.
4. **तुमच्याशिवाय काहीही बाहेर जात नाही** — posts go out only when published or scheduled; Autopilot posts wait as
   drafts until approved; the website is public only after the owner approves its preview.
5. **हवं तेव्हा सोडा** — cancel in the app at any time, no fee, posts stay; take the customer list (CSV); delete the
   whole account by writing from the account email, done within 30 days.

Links at the end: Pricing, Privacy Policy, Cancellation & Refund Policy.

The page is linked from:

- the **footer of every public page** ("आमची हमी", after the policy links; also in the sitemap);
- the **landing page**, under the three points: "आमची हमी: तुमचे ग्राहक तुमचेच, विक्रीवर कमिशन नाही";
- **"माझे ग्राहक"**, inside the green "फक्त 'हो' म्हणणाऱ्यांनाच जोडा…" box: "तुमचे ग्राहक तुमचेच: आमची हमी वाचा".

## Decisions taken (owner can change any of them)

- **Only how the app already works.** Every line was checked against the code and the existing Privacy and
  Cancellation & Refund pages before it was written, and a unit test ties each promise to the code that keeps it
  (CSV download with no plan check, remove customer, Synqora never reads the customer list, UPI QR with no amount,
  order button to the shop's own `wa.me`, refund page "no cancellation fee" / "stay in your account", privacy page
  "We do not sell your data" / "within 30 days"). Nothing new is promised (no "forever", no percentages, no "nobody
  else"): the hosting providers listed on the Privacy page still store the data for us, so the page says "in the app,
  only you can see", not "nobody can".
- **No "one at a time" for every message.** The WhatsApp channel can send through the WhatsApp Business number the
  owner connects, so the page names both ways (unit test).
- **Not a legal policy.** The page has no English "binding text" box; it is a plain promise in each language and
  points to the Privacy and Refund pages for the full terms.
- **Its own date** (`siteConfig.promiseUpdated`, 2026-12-15), so changing it does not change the policy pages' dates.

## Code

- `app/promise/page.tsx` (new): `LegalPage` + `getPublicPageLanguage()`, sections from `PROMISE_SECTIONS`.
- `lib/config/promise.ts` (new): `PROMISE_PATH`, `PROMISE_SECTIONS` (titles and lines, in order).
- `lib/config/site.ts`: `promiseUpdated`; `LEGAL_LINKS` gains `promise`; `/promise` in `PUBLIC_ROUTES` and
  `SITEMAP_ROUTES`.
- `app/page.tsx`: the landing link. `app/dashboard/customers/page.tsx`: the link in the policy box.
- Words: 26 new keys in en/mr/hi (`legal.link.promise`, `promise.*`).

No migration, no server write, nothing stored, no AI, no credits.

## Tests

- Unit `tests/unit/competitor-stage-27.test.ts` (9): public route, sitemap and footer; links from landing and
  customers; every word in three languages with the same placeholders; each promise against the code or policy page
  that keeps it; nothing promised beyond the app.
- e2e `tests/e2e/competitor-stage-27.spec.ts` (2; reads and writes nothing, safe on production): signed out in
  English and Marathi (footer link, landing link, five sections, policy links, sitemap); signed in from "माझे ग्राहक"
  (the logo goes back to Home).

## Checks (2026-12-15)

lint, typecheck, unit 936/936 (58 files), build pass; e2e on a local Pro server stage 27 2/2 + hardening 8/8 + stage
22 6/6; phone 360 px in Marathi (promise page, landing page) and English (customers page): no sideways scrolling.

Words: [COMPETITOR_FEATURES_STAGE_27_MARATHI.md](COMPETITOR_FEATURES_STAGE_27_MARATHI.md) (26 new).

## Production (2026-12-15)

Health shows release `987e434`; `/promise` answers 200 signed out; e2e stage 27 against `https://dukaansathi.co.in`
(Lite on) 2/2; no runtime errors since the release; no test shops, customers, setup rows or offerings left and the
test accounts' language is back to English (checked with SQL; no real shop touched).
