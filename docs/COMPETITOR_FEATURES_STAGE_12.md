# Competitor features stage 12 — simpler poster and publish screens

**Status: built and checked 2026-12-14** (owner's choice "Poster आणि Publish screens सोपे", the first of the three
picked on 2026-12-14; "App चा वेग" and "Review reply ला बोलून review टाकणं" come next). Decisions were made on the
owner's standing "dont ask me do on your own" and are listed below; the owner can ask for any of them to change.

## What changed

Same rule as Create (Phase 10 Stage F) and the reel/carousel screens (stage 11): **one main button near the top,
the rest folded under one tap** (`FoldCard`).

### Poster (`/dashboard/content/<id>/poster`)

- Preview, then the one large "Save poster" button right under it.
- Then the **picture** (the thing owners change most), unfolded.
- Folded: "Text on the poster" (as before), **"Design, size and colours"** (Brand Kit tick, the designs, the size;
  its status line shows the design and size, e.g. "Special Offer · 4:5") and **"Or let AI design the whole poster"**
  ("Optional · …").
- The eight small design previews are drawn only once the design fold is opened (`FoldCard lazy`), so the page
  draws less on a cheap phone.

### Publish (`/dashboard/content/<id>/publish`)

- One column in the order the owner thinks: **where** (accounts) → **how it will look** (the preview, right under
  the accounts) → folded **"Change the post text"** (its status line is the start of the text) → folded
  **"Change the picture"** / "Change the picture or video" ("Shown in the preview above") → **when** → the check
  box and the one large "Publish now" / "Schedule post" button.
- A fold opens by itself when there is a problem inside it (text too long or missing, a picture of the wrong size,
  a reel that needs a video, Instagram sound), so the owner sees what to fix.
- With several accounts, their previews sit side by side and scroll sideways instead of one under another.
- With no account chosen yet: "Choose an account above to see the post here."
- With no picture at all, "make a poster" stays unfolded (it is needed).

No rule changed: the same Server Actions, checks, credits and saved data; only the layout moved.

## Heights on a 360 px phone (seeded post with a saved poster, one Facebook page)

| Screen | Before (en) | After en | After mr | After hi |
|---|---|---|---|---|
| Poster | 2761 px | 1551 px | 1551 px | 1551 px |
| Publish | 2249 px | 1929 px | 1929 px | 1905 px |

No sideways scrolling in any language. The publish page is still the longest because the preview is the check the
owner confirms before posting; it stays unfolded on purpose.

## Words

7 new — [COMPETITOR_FEATURES_STAGE_12_MARATHI.md](COMPETITOR_FEATURES_STAGE_12_MARATHI.md).

## Checks (2026-12-14)

- lint, typecheck, unit (new `tests/unit/competitor-stage-12.test.ts`), build.
- e2e on a local server with the test providers: `media`, `direct-poster`, `experience` (Brand Kit inside the
  design fold), `publishing` on a temporary Premium subscription, `carousel`, `reel-video`, `ai-video`.
  A new helper `openFold()` (`tests/e2e/helpers.ts`) opens a fold only when it is closed.
- Phone screenshots at 360 px in mr/hi/en.

## Files

- Changed: `components/media/poster-editor.tsx`, `components/media/direct-poster-panel.tsx` (`bare`),
  `components/publishing/publish-form.tsx`, `components/ui/fold-card.tsx` (`lazy`), `lib/i18n/messages/{en,mr,hi}.ts`,
  e2e `helpers`, `media`, `direct-poster`, `experience`, `publishing`, `carousel`, `reel-video`, `ai-video`.
- New: this doc, the words doc, `tests/unit/competitor-stage-12.test.ts`.
