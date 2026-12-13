# Competitor features — stage 8: comparing the shop with nearby shops on Google (2026-12-13)

Owner's go-ahead (2026-12-13): "ho". Their answers:
- **What to show:** "नावासह यादी (शिफारस)": a list with each shop's name, Google stars and number of reviews, the
  owner's shop marked, "Google Maps" next to the list, and tips to get more reviews (Review QR, review message).
- **Who:** "सगळ्यांना, credit नाही (शिफारस)": Lite and Pro, every plan including Free; no credits are used.
- **How far:** "2 km, कमी मिळाली तर 5 km (शिफारस)": the same kind of shops within 2 km; within 5 km when fewer than
  3 other shops are found.
- **How often:** "महिन्यात एकदाच": one comparison per India-time calendar month. Google's rules do not allow keeping
  the list, so it shows only at that moment; the owner is told so before the tap.
- **Finding the shop:** a Google search with the shop's own saved name and town; the owner taps "हे माझं दुकान" on
  their own shop. Only Google's ID for it (the place ID) is saved.
- Until the owner adds a Google Places key, the page says "लवकरच".

Marathi words, **waiting for the owner's approval**:
[COMPETITOR_FEATURES_STAGE_8_MARATHI.md](COMPETITOR_FEATURES_STAGE_8_MARATHI.md) (38 new, 0 changed).

## 1. Google's rules this follows
Checked on Google's own pages (Places API (New) policies, attribution and pricing, 2026-12-13):
- **Only the place ID is stored.** Place IDs may be kept for good; names, ratings, review counts, addresses and
  coordinates are fetched for each comparison, shown on that screen only and never stored (not in the database, not
  in logs, not in the browser's storage). Closing the page loses the list; that is why it is once a month.
- **Attribution:** the words "Google Maps", untranslated (`translate="no"`), on one line, 12–16 px, #5E5E5E on light
  and white on dark, next to the shops found when searching and under the list (`GoogleMapsAttribution`).
- **No content of our own made from Google's:** the page shows Google's stars and review counts as they are (sorted,
  most reviews first). No averages, scores or ranks of our own (a unit test checks the words).
- **Field masks:** every call names exactly the fields it needs, which also decides what Google bills:
  - finding the shop: Text Search, `places.id,places.displayName,places.formattedAddress` (Text Search Pro);
  - the owner's shop: Place Details, `id,displayName,location,rating,userRatingCount,primaryType,googleMapsUri`
    (Place Details Enterprise);
  - nearby shops: Nearby Search by type (or Text Search by words in a square), with rating, review count, Maps link
    and business status (Enterprise). Closed shops are left out.

## 2. What the owner sees (`/dashboard/nearby`, Lite and Pro)
- **Entry:** Lite "माझं दुकान" list; Pro "माझं दुकान" → "इतर सर्व" → "दुकान आणि प्लॅन" (next to "किती लोकांनी
  पाहिलं"); and a line under the Google profile score card on the Google setup step.
- **Off** (no key): "लवकरच: Google वर जवळच्या दुकानांशी तुलना." Nothing is asked of Google.
- **Find your shop:** the search words are shown first (`shopSearchWords()`: name, village or taluka, district,
  state, as saved). Up to 5 shops come back; "हे माझं दुकान" saves the place ID (`chooseMyShopAction`);
  "यातलं कोणतंच माझं दुकान नाही" points to the Google step (the shop may not be on Google Maps yet). At most 10
  searches a day.
- **Compare:** "Google वरचं तुमचं दुकान निवडलं आहे" with "हे माझं दुकान नाही? परत निवडा" (forgets the place ID), the
  once-a-month warning, then "तुलना दाखवा". The list: position, name (a link to Google Maps, opens in a new tab),
  "4.5 स्टार" or "अजून स्टार नाहीत", "64 रिव्ह्यू"; the owner's shop marked "तुमचं दुकान"; "Google Maps" and the
  source line under it; tips linking to the Review QR step and the review WhatsApp message.
- **After this month's comparison:** "या महिन्याची तुलना पाहून झाली. पुढची तुलना {1st of next month} ला."
- **The shop is gone from Google:** the place ID is forgotten, the month's comparison is given back, and the owner
  finds the shop again.
- **Kind "इतर":** the type Google gives the shop is used when it is specific (e.g. `florist`); otherwise only the
  owner's own row is shown with a note to choose the right kind in the profile; the month's comparison is given
  back, and that look counts as one of the day's 10 searches (so Google is never asked more than 10 times a day for it).

## 3. Which shops are "the same kind"
`NEARBY_KINDS` (`lib/config/nearby.ts`): Google place types from Table A for most categories (e.g. grocery:
`grocery_store`, `supermarket`, `convenience_store`, `general_store`; medical: `pharmacy`, `drugstore`), searched with
Nearby Search, nearest first, 20 at most. Categories Google has no type for are searched by words in a square around
the shop (Text Search with `locationRestriction.rectangle`): repair, coaching, agro inputs, dairy, farm equipment,
stationery. "other" uses the shop's own Google type when it is not a general one (`NEARBY_GENERAL_TYPES`).

## 4. Limits and cost
- **In the database** (`nearby_begin()`, migration `20261213145208_nearby_comparison.sql`): one comparison per
  India-time month and 10 shop searches per India-time day, per shop. Each Google search is claimed first in
  `nearby_checks`; when Google did not answer it is given back (`nearby_release()`, only the owner's own, only
  within 10 minutes). Both functions need the server secret, so owners cannot reset their own count; owners can only
  read their own rows (RLS). Rows older than 40 days before the month start are removed on the next claim.
- **Short-window rate limits** (`lib/config/rate-limits.ts`): `nearby_find` 5, `nearby_compare` 5, `nearby_choose`
  20 per 10 minutes.
- **Google calls per comparison:** 1 Place Details + 1 or 2 nearby searches. Per shop search: 1 Text Search. With
  Google's free monthly calls (India pricing lists 7,000 free Nearby Search Enterprise and Place Details Enterprise
  calls and 35,000 free Text Search Pro calls a month; the owner should check the current numbers in Google Cloud),
  a few thousand shops a month stay inside the free calls.
- No automatic retries; a 10-second timeout per call.

## 5. Code
- Provider interface `services/places/types.ts`; Google Places API (New) over plain HTTPS, no SDK
  (`services/places/providers/google.ts`, server-only, `GOOGLE_PLACES_API_KEY` in the `X-Goog-Api-Key` header, never
  logged); test provider (`providers/mock.ts`, `PLACES_PROVIDER=mock`, refused in production); choice in
  `services/places/provider.ts` (unset = Google when the key is set, else off).
- Pure helpers `lib/nearby/compare.ts` (`isPlaceId`, `safeMapsUrl`, `nearbyKind`, `needsWiderSearch`,
  `buildComparison`, `shopSearchWords`, `squareAround`).
- Server: `lib/services/nearby.ts` (`findMyShop`, `saveMyShop`, `compareNearby`, `nearbyAvailable`),
  `lib/data/nearby.ts` (`getNearbyMonth`), actions `app/dashboard/nearby/actions.ts` (session and shop checked again,
  Zod `chooseShopSchema`, rate limits).
- UI: `app/dashboard/nearby/page.tsx`, `components/nearby/nearby-panels.tsx` (Google's answer lives only in the
  screen's memory).
- Database: `businesses.google_place_id` (format check, same rule as `isPlaceId()`), `nearby_checks`,
  `nearby_begin()`, `nearby_release()`.
  Applied to production on 2026-12-13 (owner's "yes please"): `20261213145208_nearby_comparison.sql` and
  `20261213145427_nearby_checks_business_owner_index.sql` (index on the shop link, asked for by the performance advisor).

## 6. Tests
- Unit `tests/unit/competitor-stage-8.test.ts` (22): helpers, the Google provider with a fake `fetch` (URLs, headers,
  field masks, bodies, closed shops, errors, 404, no key = no call), the test provider, limits = migration, provider
  choice, navigation, words in mr/hi, "Google Maps" untranslated, no score words.
- pgTAP `supabase/tests/database/nearby.test.sql` (28): column format, RLS, the shop-link index, no direct writes, wrong secret, kinds,
  10 finds a day then the next India-time midnight, one comparison a month then the 1st of next month, giving back,
  owners see and give back only their own, last month's comparison does not count.
- e2e `tests/e2e/competitor-stage-8.spec.ts` (needs the migration and a local server with `PLACES_PROVIDER=mock`;
  `E2E_PLACES_OFF=1` checks the "लवकरच" page against a server without a key).

## Deployed (2026-12-13, release `442e131`)
- Migrations applied to production; pgTAP 28/28 in a rolled-back transaction; advisors checked.
- Local checks: lint, typecheck, unit 672/672, build; e2e stage 8 Lite 3 + Pro 3 + "लवकरच" 1 passed; regression
  stages 1–5, 7, experience, foundation, analytics 44 passed + 4 expected skips; phone check 360 px mr/hi/en (Lite and
  Pro), including the list and "this month's comparison seen".
- Production (Lite on, no key yet): "लवकरच" e2e passed, no runtime errors, no test data left.

## Owner's steps (Google Places key)
1. Google Cloud console → the "Dukaan Sathi" project → APIs & Services → Library → **Places API (New)** → Enable
   (billing must be on for the project; Google's free monthly calls apply first).
2. APIs & Services → Credentials → Create credentials → API key. Edit it: **API restrictions → Restrict key → Places
   API (New)** only. (No website restriction: the app calls Google from its server.)
3. Optional: Google Cloud → Billing → Budgets & alerts, a small monthly budget with an email alert.
4. Vercel → Project → Settings → Environment Variables: `GOOGLE_PLACES_API_KEY`, **Production** only,
   **Sensitive**. Then tell me "Places key टाकली": I redeploy and check one real comparison with the owner's own shop.
