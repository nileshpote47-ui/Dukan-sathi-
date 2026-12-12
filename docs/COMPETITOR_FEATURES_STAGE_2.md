# Competitor features — stage 2: ready pictures (2026-12-12)

Owner's request (2026-12-12): "पुढची स्टेज घे". The owner asked me to suggest stage 2, then chose all four features.
Owner's decisions (2026-12-12, each the recommended option):
- (a) A price changed on the rate card is saved to the shop profile.
- (b) Greetings come from a fixed list written in the app and approved by the owner. No AI.
- (c) Sharing is from the phone only (WhatsApp, status, save). Nothing is posted to Facebook or Instagram.
- (d) A card on Home in both Lite and Pro, and one line on My Dukaan.

No database migration. No AI, no credits, no new vendor. Marathi words for approval:
`docs/COMPETITOR_FEATURES_STAGE_2_MARATHI.md`.

## Where it is
- **Hub:** `/dashboard/ready` ("दुकानासाठी तयार चित्रं"), four tiles. Pages: `rate-card`, `visiting-card` (+ `print`),
  `greeting`, `review`.
- **Works in Lite and Pro.** The pages do not call `proOnly()`. `liteTabFor()` maps `/dashboard/ready*` to the Lite
  Home tab; in Pro they sit under Home and in the sidebar's "Create" group (`nav.ready`).
- **Entry points:** a "तयार चित्रं" card (`ReadyHomeCard`) on Pro Home and the Lite home, and a row on Lite My Dukaan.
- **Review:** the review message is also on the setup journey's Review QR step, once the review link is saved.

## Pictures
- Drawn in the owner's browser with the existing poster painter (`drawPoster()`, `components/media/poster-canvas.tsx`).
  The ops are pure functions in `lib/ready/layouts.ts` (`layoutRateCard`, `layoutGreeting`, `layoutVisitingCard`,
  `qrOps`), unit-tested to stay inside the frame.
- **Owner data only:** shop name, category, phone, WhatsApp, address, logo (Brand Kit), offerings and prices, the
  public website link or the Google Maps link. Nothing is invented. Footer: the phone, else the village/taluka/district
  (`footerLine()`).
- **Language:** the shop's content language, else the app language (`pictureLanguage()`). Digits are always 0–9
  (dates use `-u-nu-latn`).
- **Sizes:** post 1080 × 1350 or status 1080 × 1920 (`READY_PICTURE_SIZES`). The visiting card is 1050 × 680 (85 × 55 mm).
- **Share:** the phone's share menu (`navigator.share` with the file), else a download. File names are ASCII
  (`readyFileName()`; a Marathi-only shop name gives `dukaan-…`).

## 1. दरपत्रक (rate card)
- The owner ticks up to 12 of their offerings (`RATE_CARD_MAX_ITEMS`) and types prices. An item without a price is
  not on the picture.
- Heading chips: आजचे भाव / आमची दरयादी / आमच्या सेवा, plus today's date.
- **"भाव जतन करा"** saves the prices to `business_offerings.price_text` through `saveRatePricesAction`
  (`app/dashboard/ready/actions.ts`). The flow: the Zod `offeringPricesSchema` check, the onboarded business resolved
  on the server, then `allowRequest('rate_card_prices')` (30 per 10 min), then `updateOfferingPrices()`
  (`lib/services/profile.ts`, filtered by owner; RLS and column grants already allow it). Another owner's offering
  ids are refused and nothing of theirs changes (e2e test).
- With no offerings, the page links to the profile's offerings question and comes back (`journey` return `rates`).

## 2. व्हिजिटिंग कार्ड
- Logo, name, category, phone, WhatsApp and address (street, village, taluka, district in the shop's language, PIN;
  no state). Rows are dropped from the end if they do not fit.
- QR: the public website (published and inside its paid year, `getOpenWebsiteUrl()`), else the Google Maps link
  (`googleLink()`), else none. A "missing" box links to what is not saved (contact, address, Maps link).
- PNG download or share. **Print:** `/dashboard/ready/visiting-card/print` lays out 10 cards on A4 (`@page` 10 mm),
  shown smaller on phones; the phone's print menu also saves a PDF.

## 3. शुभेच्छा (greetings)
- **Good morning:** 31 lines (`greet.morning.1…31`), one per day of the month; "दुसरी ओळ" shows the next one.
- **Festivals:** from the app's festival calendar (`lib/config/festivals.ts`), title plus one line.
- **Special days:** 16 (`SPECIAL_DAYS`, `lib/config/greetings.ts`). Four are Maharashtra only: Shivaji Jayanti
  19 Feb, Marathi Bhasha Din 27 Feb, Maharashtra Din 1 May, Krishi Din 1 Jul. Kamgar Din (1 May) is shown outside
  Maharashtra only. A shop with no state counts as Maharashtra.
- The page shows today's occasions plus up to 3 in the next 10 days (`upcomingOccasions()`), and always Good morning.

## 4. Review मागा
- A WhatsApp message with the shop name and the saved Google review link (`reviewMessage()`). The owner can edit it,
  then "WhatsApp वर पाठवा" (wa.me with the text, no number, so the owner picks the customer) or copy it.
- Without a saved review link: the page sends the owner to the Review QR step to save it.

## Tests
- Unit: `tests/unit/competitor-stage-2.test.ts` (28): config, Lite tab, A4 fit, rate rows and schema, layouts in
  frame, card facts and address, QR ops, greetings (lookahead, Maharashtra), words in all 3 languages, review message,
  footer, ASCII file names, journey returns. `i18n-keys.test.ts` lists the new key families.
- E2E: `tests/e2e/competitor-stage-2.spec.ts` (7, Lite and Pro): Home card and hub, rate card empty state, prices saved
  plus both picture sizes, owner B cannot change owner A's prices, visiting card PNG and print sheet, greeting,
  review message and WhatsApp.
- Phone check at 360 px in Marathi, Hindi and English (Pro) and Marathi (Lite): no axe violations, no sideways
  scrolling. Every picture was looked at.
