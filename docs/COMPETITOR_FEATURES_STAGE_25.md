# Competitor features stage 25 — festival posters for the whole year

**Status: deployed to production 2026-12-15 (release `856d735`).** From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P1
plan, feature 37 "सणाचे पोस्टर एकदाच बनवून सगळ्या दुकानांना, फक्त logo/नाव बदलून"), the owner's choice "A and B"
after stage 23 (B = this library; A = the QR stand, stage 24). Built on the owner's standing "dont ask me do on your
own"; the decisions below can be changed on the owner's word.

## What changed

A new ready tool **"सणांचे पोस्टर"** (`/dashboard/ready/festivals`, Lite and Pro, every plan; in "तयार चित्रं" after
"शुभेच्छा") gives a ready poster for every festival and special day of the next year:

1. The page opens on the **soonest occasion** (its name, date and "7 दिवस बाकी" / "आज") with its poster drawn with
   the shop's own name, phone (else place) and logo in the footer band.
2. **"डिझाइन"**: three looks — "सणाचे रंग" (the festival's own colours), "हलका" (light paper with a coloured frame)
   and "माझ्या दुकानाचे रंग" (the shop's saved brand colours).
3. Post (1080 × 1350) or status (1080 × 1920) size; shared through the phone's share menu or downloaded as a JPG.
4. **"कोणता सण?"**: the next six occasions as buttons, "सगळे दाखवा (32)" for the whole year (a Maharashtra shop has
   32 in the next 365 days; shops elsewhere get Labour Day instead of the Maharashtra days, as on the greetings page).
5. For a festival inside the festival-offer window (stage 5), a button **"या सणाची ऑफर ग्राहकांना पाठवा"** opens
   `/dashboard/customers/festival?f=<festival>`.
6. "शुभेच्छा" (greetings) has a new card "वर्षभरातल्या सगळ्या सणांचे पोस्टर" linking here; `?o=festival-diwali`
   opens one occasion (unknown ids are ignored).

The note under the picture says that a festival can fall a day earlier or later in some places and that Eid depends
on the moon.

## The pictures

Each occasion has its own drawing, made from shapes in code (`motifOps()`, 28 drawings: diyas, kite, tricolour, gudi,
rakhi, Holi colours, crescent, Christmas tree, fireworks, modak, dandiya, aapta leaves, bel leaves, sun, sunrise over
hills, fort, coins, book, flowers, shield, gear, tree, lotus, wheat, heart, charkha, balloons) and a top decoration
(`decorOps()`: marigold toran, bunting, tricolour bunting). **No deities, no people, no downloaded pictures, no AI.**
Words are only the owner-approved greetings already used on the greetings page (`greet.festival.*`,
`greet.festival.line`, `greet.day.*`), in the shop's post language (`pictureLanguage()`). Every design keeps the
title readable (contrast ≥ 3 against both ends of the background; unit test).

## Rules

- Pure code, unit-tested: `posterOccasions()` (`lib/ready/festival-posters.ts`: festivals only from the checked
  calendar `lib/config/festivals.ts`, nothing after it invented; fixed special days by their next date; region as on
  the greetings page), the art table (`lib/config/festival-posters.ts`), `motifOps()` / `decorOps()`
  (`lib/ready/festival-art.ts`) and `layoutFestivalPoster()` (`lib/ready/layouts.ts`).
- Drawn only in the owner's browser (`drawPoster()` via `ReadyCanvas`); shared or downloaded, never published by the
  app.
- No migration, no server write, nothing stored, no AI, no credits; the page re-checks the session
  (`requireOnboardedBusiness()`).

## Decisions (owner's standing go-ahead)

- **Drawn in code, not stored pictures** — "made once for every shop" without a picture store: the same drawing for
  every shop, only the name, phone and logo change; the app stays fast on slow phones (nothing to download).
- **No gods or people** — any shop of any faith can use every poster; no likeness to get wrong.
- **Three looks** — festive colours by default; light for shops that print; the shop's own colours for brand feel.
- **The whole year, soonest first** — the owner can prepare ahead; festivals past the checked calendar are not
  guessed.

## Code

- `lib/config/festival-posters.ts`: `POSTER_DESIGNS`, `POSTER_MOTIFS`, `FESTIVAL_POSTER_ART`, `SPECIAL_DAY_POSTER_ART`.
- `lib/ready/festival-art.ts` (pure): `motifOps()`, `decorOps()`.
- `lib/ready/festival-posters.ts` (pure): `posterOccasions()`, `nextFixedDate()`, `posterArtFor()`.
- `lib/ready/layouts.ts`: `festivalPosterColors()`, `layoutFestivalPoster()`.
- `components/ready/festival-poster-maker.tsx`; `app/dashboard/ready/festivals/page.tsx`.
- `lib/config/ready.ts` (`festivals` tool), `components/ready/ready-tiles.tsx` (icon), `lib/ready/facts.ts`
  (`festival-poster` file name), `app/dashboard/ready/greeting/page.tsx` (link card).
- Words: 15 new keys in English, Marathi and Hindi —
  [COMPETITOR_FEATURES_STAGE_25_MARATHI.md](COMPETITOR_FEATURES_STAGE_25_MARATHI.md).

## Tests

- Unit `tests/unit/competitor-stage-25.test.ts` (13): the occasion list (order, today counts, Maharashtra and other
  regions, next year's fixed days, nothing after the calendar); every occasion has a drawing; readable title in every
  design; every drawing and decoration inside its box, shapes only; every occasion × design × size × logo inside the
  picture with the words above the footer; only approved words; the three designs differ; tool order, Lite tab, file
  name and the greetings link; no AI, credits, server writes or web addresses; every word in mr/hi.
- e2e `tests/e2e/competitor-stage-25.spec.ts` (5, Pro and Lite): the tile opens the soonest occasion, designs, JPG
  1080 × 1350 and 1080 × 1920; the list (show all, pick, `?o=`, a broken `?o=`); the greetings link and the festival
  offer link (with `E2E_FESTIVAL_TODAY=2026-12-20`: Christmas); another owner's file name and signed out; Marathi.
- Updated: `tests/unit/competitor-stage-2.test.ts` (nine ready tools).
- Every poster was drawn on a local server (mr, all 32 occasions festive, light and brand samples) and checked by eye.
