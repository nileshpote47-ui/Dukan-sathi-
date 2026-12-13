# Competitor features stage 11 — simpler reel and carousel screens

**Status: built and checked 2026-12-13** (owner's choice "Reel आणि carousel screens सोपे", the third of the three
picked on 2026-12-13). Decisions were made on the owner's standing "dont ask me do on your own" and are listed below;
the owner can ask for any of them to change.

## What the owner asked for

The reel (storyboard) and carousel screens were long: on a 360 px phone the owner scrolled past the summary, the
video card, the voiceover card and the AI video card before reaching the button they need. The same rule as the
Create screen (Phase 10 Stage F) now applies: **one main button near the top, the rest folded under one tap**.

## What changed

### Reel (`/dashboard/content/<id>/storyboard`)

- **One main button under the preview.** While the scenes have changes that are not saved (or were never saved),
  it is "Save storyboard" (with the line "Save the scenes; then the button to make the video comes here", or the
  reel limits in red when the scenes are too many, too few or too long). Once the scenes are saved, the reel video
  card takes its place: "Make video"; when a video exists and the post can be published, "Publish as Reel / Short"
  is the main button and "Make video again" and "Download MP4" are smaller buttons under it.
- **Voiceover and AI video are folded** below the scenes (`FoldCard`), each with one line saying what it is
  ("Optional · …") or what is done ("Voice added · Ritu"). The AI video fold opens by itself while a part's video is
  being made. Shops without AI video still see the one-line "Premium plan" note, unfolded.
- **Fewer things in the scenes header**: just "Scenes", the "4 scenes · 12 seconds" line (red when outside the
  limits) and "Open all". "Fit times to text" and "Rebuild from script" moved into "More options" under the list,
  with the limits text. Rebuilding still asks first.
- The old summary card and the "make the video below" note were removed (the main button says it now).
- The "no voice yet" hint now points to the folded "Voiceover" card below the scenes.

### Carousel (`/dashboard/content/<id>/carousel`)

- "Save carousel" is the one large main button.
- The badge and call-to-action fields are folded per slide ("Offer badge and button text (optional)"); the fold is
  open when the slide already has one of them, so nothing the owner wrote is hidden.
- Design, size and shop details are one fold ("Design, size and shop details", with the design name and size as its
  status line).

### Shared

- New `components/ui/fold-card.tsx`: a card that opens with one tap (native `<details>`, works with a screen reader
  and without JavaScript). Its content stays in the page while folded, so waiting for a voiceover or an AI video
  keeps running. It opens by itself when told to (`defaultOpen` turning true after a refresh) but only the owner
  closes it.
- `VoiceoverPanel` and `ReelAiVideoPanel` take `bare` to sit inside a fold without their own card and title.

No rule changed: the same Server Actions, credits, checks and saved data are used; only the layout moved.

## Heights on a 360 px phone (seeded reel of 3 scenes, seeded carousel of 5 slides)

| Screen | Before (mr) | After mr | After hi | After en |
|---|---|---|---|---|
| Reel | 2817 px | 1829 px | 1829 px | 1897 px |
| Carousel | 3292 px | 2174 px | 2158 px | 2150 px |

No sideways scrolling in any language.

## Words

6 new, 1 changed, 1 removed — [COMPETITOR_FEATURES_STAGE_11_MARATHI.md](COMPETITOR_FEATURES_STAGE_11_MARATHI.md).

## Checks (2026-12-13)

- lint, typecheck, unit 706/706 (new `tests/unit/competitor-stage-11.test.ts`, 6), build.
- e2e on a local server with the test providers (`AI_PROVIDER`, `VOICE_PROVIDER`, `VIDEO_PROVIDER`,
  `PUBLISHING_PROVIDER` = mock): `media` (storyboard and voiceover inside the fold), `reel-video` (make, remake with
  voice, publish as the main button), `carousel` (design fold, badge fold, swipe), `ai-video` on a temporary Premium
  subscription (the fold opens and stays open while parts are made), `competitor-stage-10` — all passed.
- Phone screenshots at 360 px in mr/hi/en.

## Files

- New: `components/ui/fold-card.tsx`, this doc and the words doc.
- Changed: `app/dashboard/content/[id]/storyboard/page.tsx`, `components/media/storyboard-editor.tsx`,
  `components/media/reel-video-panel.tsx`, `components/media/voiceover-panel.tsx`, `components/media/ai-clip-panel.tsx`,
  `components/media/carousel-editor.tsx`, `lib/i18n/messages/{en,mr,hi}.ts`, e2e `media`, `reel-video`, `carousel`,
  `ai-video`.
