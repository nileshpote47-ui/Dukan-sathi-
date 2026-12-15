# Competitor features stage 24 — one QR stand for the counter

**Status: deployed to production 2026-12-15 (release `131904c`).** From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल" (P1 plan,
feature 3 "एकत्र QR stand"), the owner's choice "A and B" after stage 23 (A = this stand). Built on the owner's
standing "dont ask me do on your own"; the decisions below can be changed on the owner's word.

## What changed

A new ready tool **"QR स्टँड"** (`/dashboard/ready/stand`, Lite and Pro, every plan; the last tile of "तयार चित्रं",
after "ऑफरसाठी जोडा QR") puts the shop's QR codes on one A4 sheet for the counter:

1. **UPI पेमेंट** — the shop's saved UPI ID (the same QR as the UPI tool: no amount, `upiPayLink()`).
2. **Google review** — the shop's saved Google review link (only Google's own hosts, `googleLink()`), with
   "Google वर review द्या" / "फोनच्या कॅमेऱ्याने स्कॅन करा आणि review लिहा" (no "happy customers" words: Google's rule).
3. **ऑफरसाठी जोडा** — `wa.me` to the shop's WhatsApp (else phone) with the approved join message (stage 4).

Only QR codes whose detail is saved are drawn; the page lists the others with a link to save them ("UPI ID जतन करा",
"Google review link जतन करा", "WhatsApp नंबर जोडा"; with nothing saved: "अजून एकही QR तयार करता येत नाही." and
"आधी यापैकी एक जतन करा"). With two or three, chips "कोणते QR हवेत?" choose which go on the sheet (at least one stays:
"कागदावर किमान एक QR राहतो."). The sheet is shared or downloaded as a PNG (1240 × 1754, A4 at 150 dpi) or opened on
"A4 वर छापा" (`/dashboard/ready/stand/print?show=pay,review,join`) and printed.

The sheet: the shop's logo (when saved) and name, the "इथे स्कॅन करा" heading, one white card per QR (QR on the left,
title, the UPI ID / review line / WhatsApp number, and how to scan on the right), and the shop's contact line at the
foot. One QR alone is drawn exactly as the existing big counter QR (`layoutQrCard()`).

## Printing so every QR scans

The join QR carries the WhatsApp message (about 370 characters in English, 580 in Marathi/Hindi once encoded), so it
has about three times the squares of the UPI or review QR (93 × 93 against 29 × 29 in Marathi). Cards therefore share
the page by QR size: the denser QR gets the taller card. On a three-QR A4 sheet every square prints at least 0.6 mm
(unit test) and every QR at least 35 mm; the UPI ID or number stays on one line (smaller type rather than a break),
and the words shrink together until they fit inside their card.

## Rules

- Drawn only in the owner's browser (`drawPoster()` via `ReadyCanvas` / `A4Sheet`) from pure code:
  `buildQrStand()` (`lib/ready/stand.ts`) picks the blocks only from the shop's saved details, in the post language
  (`pictureLanguage()`); `layoutQrStand()` (`lib/ready/layouts.ts`) places them.
- `?show=` on the print page is read only by `parseStandKinds()`: unknown words are ignored, nothing valid = all kinds.
- No migration, no server write, nothing stored, no AI, no credits; the pages re-check the session
  (`requireOnboardedBusiness()`).

## Decisions (owner's standing go-ahead)

- **A4 portrait, one sheet** — the same size as the existing UPI and join QR print pages; folded or framed on the counter.
- **Order pay → review → join** — the payment QR is the one customers look for first.
- **The review card follows Google's rule** — the same neutral words as stage 23.
- **No new saved data** — a shop fills the missing QR codes from their existing pages; the profile's WhatsApp step
  comes back to the stand (`stepHref('contact', 'stand')`).

## Code

- `lib/ready/stand.ts` (pure): `STAND_KINDS`, `buildQrStand()`, `chosenBlocks()`, `parseStandKinds()`, `standPrintHref()`.
- `lib/ready/layouts.ts`: `layoutQrStand()` (+ `fitFew()`, `fitStandText()`).
- `components/ready/stand-maker.tsx`: chips, picture, share/download, print link; `StandSheet` for the print page.
- `app/dashboard/ready/stand/page.tsx`, `app/dashboard/ready/stand/print/page.tsx`.
- `lib/config/ready.ts` (`stand` tool), `components/ready/ready-tiles.tsx` (icon), `lib/ready/facts.ts` (`qr-stand`
  file name), `lib/profile/journey.ts` (return target `stand`).
- Words: 19 new keys in English, Marathi and Hindi —
  [COMPETITOR_FEATURES_STAGE_24_MARATHI.md](COMPETITOR_FEATURES_STAGE_24_MARATHI.md).

## Tests

- Unit `tests/unit/competitor-stage-24.test.ts` (14): order and approved words; missing details; a bad UPI ID left
  out; no review-gating words; `?show=` parsing; inside the A4 page with 2–3 QR codes, logo or not; every square ≥ 0.6
  mm and denser QR larger; card words inside their card; the UPI ID on one line; one QR = the counter QR; long words
  cut; tool order and Lite tab; return target; no AI/credit/server write; every word in mr/hi.
- e2e `tests/e2e/competitor-stage-24.spec.ts` (5, Pro and Lite): nothing saved; the number only; all three (chips,
  at least one kept, PNG 1240 × 1754, print page, a broken `?show=`); another owner and signed out; Marathi.
- Updated: `tests/unit/competitor-stage-2.test.ts` (eight ready tools).
