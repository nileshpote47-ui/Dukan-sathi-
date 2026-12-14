# Competitor features stage 16 — how many people saw the shop's website

**Status: deployed to production 2026-12-14 (release `70ceefb`)** (owner's choice "Website ला किती लोक आले", the second of the three picked on
2026-12-14: after "Net गेलं तरी लिहिलेलं जपणं" and before the Synqora plan). Decisions were made on the owner's standing
"dont ask me do on your own" and are listed below; the owner can ask for any of them to change.

## What changed

An owner who paid for the website had no way to know whether anyone opened it. Now:

1. **A card "तुमची वेबसाइट किती लोकांनी पाहिली"** on My Dukaan (Pro and Lite) and on the website setup step shows three
   numbers: **आज**, **मागचे ७ दिवस**, **या महिन्यात**, with the line "एक फोन दिवसातून एकदाच मोजला जातो. या app मधून
   वेबसाइट उघडल्यावर तुमचा स्वतःचा फोन मोजला जात नाही." and, at first, "{date} पासून मोजत आहोत."
2. With no visits yet: "अजून कोणी पाहिली नाही. वेबसाइटचा पत्ता ग्राहकांना WhatsApp वर पाठवा." and two buttons on My
   Dukaan: **open the website** and **"WhatsApp वर पाठवा"** (the owner's own WhatsApp, `wa.me/?text=` with
   "आमच्या दुकानाची वेबसाइट: <address>"; the owner picks who gets it).
3. When the website's paid year is over (closed): "तुमची वेबसाइट आत्ता बंद आहे, त्यामुळे ती कोणालाही दिसत नाही. हे
   आकडे आधीचे आहेत." and no buttons.
4. The card shows only once the website has gone public at least once.

## How a visit is counted

- The shop website (`<slug>.dukaansathi.co.in`, `PUBLISHED` only) has a tiny script (`VisitCounter`,
  `components/site/visit-counter.tsx`). After the page has loaded it asks the phone's own storage whether this phone
  was already counted today (India time, `ds-site-visit:<slug>`); if not, it sends one empty `POST /visit` to the shop
  address and remembers the day.
- `proxy.ts` sends `POST /visit` on a shop address to `/api/site-visit/<slug>` (public route, `PUBLIC_ROUTES`), which
  skips bots, link previews (WhatsApp, Facebook, Telegram), monitors and prefetches (`isLikelyVisit()`,
  `lib/website/visits.ts`) and calls `website_count_visit(p_slug)`. It always answers 204, whatever happened, so
  nobody can learn anything from it.
- `website_count_visit()` (security definer, callable without signing in) adds 1 to the shop's number for today only
  when the website is `PUBLISHED` and inside its paid year, never more than **5,000 a day** per shop
  (`WEBSITE_VISITS_DAY_CAP`), and on the first visit of a day removes that shop's days older than 400.
- **The owner's own phone**: the app's "open website" links add `?from=owner`
  (`ownerSiteUrl()`: My Dukaan, the website setup step, the "सगळं तयार!" list). The page then marks that phone
  (`ds-site-owner:<slug>`) and is never counted on it again; the mark is removed from the address bar at once, so a
  shared link never carries it.

## Decisions (owner's standing go-ahead)

- **One number per shop per day, nothing about the visitor.** No network address, phone model, browser details,
  cookie or page path is stored or logged; the route logs only a database error code. The privacy policy has a new
  paragraph saying so.
- **"People" = phones per day**: one phone counts once a day, so a customer who opens the site five times counts once.
  Honest and simple; not "unique visitors over a month" (that would need an id kept for the visitor).
- **Today / last 7 days / this month** — not charts: one glance, no reading of graphs.
- **Counting started on 2026-12-14** (`WEBSITE_VISITS_SINCE`): the card says "{date} पासून मोजत आहोत." until its
  numbers cover the whole week and month, so nobody thinks the earlier days had no visitors.
- **Bots and link previews are not people**: WhatsApp's link preview opens the site when the address is sent; it is not
  counted.
- **No numbers for others**: only the shop's owner reads them (RLS: `owner_id = auth.uid()`, select only); visitors and
  other owners cannot.
- Draft or closed websites count nothing.

## Database

Migration `20261214085020_website_visits.sql`: table `shop_website_visits` (business, owner, India-time day, visits
0–5,000; RLS, owners may only read their own; nobody writes except the function) and `website_count_visit(p_slug)`.
pgTAP `supabase/tests/database/website_visits.test.sql` (24 tests). Security advisor: only the expected warning that a
security-definer function can be called without signing in (like `public_shop_website()`).

## Words

10 new — [COMPETITOR_FEATURES_STAGE_16_MARATHI.md](COMPETITOR_FEATURES_STAGE_16_MARATHI.md).

## Checks (2026-12-14)

- lint, typecheck, unit 766/766 (new `tests/unit/competitor-stage-16.test.ts`, 19 tests: India-time days, summary
  and "counting since", bots and previews, the phone's own mark, the 5,000 cap matches the migration, no visitor
  columns, the proxy rewrite, public route, words, screens' wiring, the route never logs visitor details, privacy),
  build.
- pgTAP 24/24 on the production database (inside a rolled-back transaction), then the migration applied.
- e2e (new `tests/e2e/competitor-stage-16.spec.ts`): a draft website counts nothing and shows no card, the shop
  address reaches the counter (`/visit` 204, `GET /visit` 404); with a prepared published website
  (`E2E_VISITS_SLUG`): a first phone is counted once (a reload is not), the owner's phone from the app is not counted
  and the address is cleaned, a second phone is counted, My Dukaan shows the numbers, the open-website and WhatsApp
  buttons, and the Marathi words. Pro 2/2 and Lite 2/2 on a local server.
- Phone check at 360 px in mr/hi/en (My Dukaan Pro and Lite, website step): no sideways scrolling.

## Files

- New: `supabase/migrations/20261214085020_website_visits.sql`, `supabase/tests/database/website_visits.test.sql`,
  `lib/config/website-visits.ts`, `lib/website/visits.ts`, `lib/data/website-visits.ts`,
  `app/api/site-visit/[slug]/route.ts`, `components/site/visit-counter.tsx`,
  `components/website/website-visits-card.tsx`, this doc, the words doc, the tests.
- Changed: `proxy.ts`, `lib/config/site.ts` (`PUBLIC_ROUTES`), `app/site/[slug]/page.tsx`,
  `app/dashboard/my-dukaan/page.tsx`, `components/lite/lite-my-dukaan.tsx`, `app/dashboard/setup/[step]/page.tsx`,
  `components/setup/setup-journey.tsx`, `types/database.ts`, `lib/i18n/messages/{en,mr,hi}.ts`, `app/privacy/page.tsx`,
  `CLAUDE.md`, `tests/e2e/README.md`.

## Production (2026-12-14)

Health `70ceefb`; `POST /api/site-visit/<anything>` answers 204; on a prepared test website one browser visit was
counted (4 → 5) and a curl and a WhatsApp-preview request were not; My Dukaan (Lite on) shows the card with the owner
link `https://<slug>.dukaansathi.co.in/?from=owner` and no sideways scrolling; stage 16 e2e on production: 1 passed,
1 skipped (it needs the shop address, which the test machine's network does not allow; checked locally); the privacy
paragraph is live; no runtime errors; test data removed (checked with SQL).
