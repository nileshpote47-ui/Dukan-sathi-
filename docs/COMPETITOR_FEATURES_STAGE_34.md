# Competitor features stage 34 — reel and carousel: every function checked, simpler screens

**Status: deployed to production 2026-12-16 (release `52830f0`; production e2e stages 1 + 13 5/5 with Lite on, no runtime errors, test data cleaned up).**

## The request

The owner asked on 2026-12-16 (verbatim): "carosoual ani reel cha ux ui check kar ani to user frendly kar ekdam sopa use karayla ani pratek function vyavsthith kam kartay ka te check kar".

In English: check the carousel and reel screens, make them very simple to use, and check that every function works.

The decisions below were made on the owner's standing instruction "dont ask me do on your own". The owner can change any of them.

## How it was checked

A temporary walkthrough ran as test owner A, in Marathi, on a 360 px phone. It was not committed. It made one reel and one carousel from start to finish:

- **Reel:** post page → make scenes → open a scene → more options → save → back to the post page → make the video → post page → "show people" → publish page.
- **Carousel:** post page → make carousel → save → post page → "show people" → publish page → post page once it was marked ready.

It took a screenshot at every step and recorded page errors. There were none, before or after the changes. The existing suites then ran (see Checks).

## What was hard to use, and what changed

1. **The owner had to find the next step.** The reel and carousel buttons sat at the very bottom of the post's page, under the AI text. Now:
   - A card **"पुढची पायरी"** sits right under the title.
   - The card shows the steps as numbered circles: reel **"सीन → व्हिडिओ → लोकांना दाखवा"**, carousel **"स्लाइड्स → लोकांना दाखवा"**. Done steps are ticked and the current step is orange.
   - The card has one big button: make the scenes, make the video, make the carousel, or **"लोकांना दाखवा"**.
   - Once the last step is reached, a smaller button opens the scenes or the carousel again.
   - The bottom links and the second publish button in the header are hidden while this card shows (posts that can still be edited).
2. **The same steps show inside both editors.** They appear at the top of the reel scenes page and of the carousel editor, so the owner always knows what comes next.
3. **A draft reel with a finished video still said "make the video again".** The main button now always moves forward: **"रील लोकांना दाखवा"**.
   - If the reel is still a draft, the button first marks it ready (same rules as everywhere: `STATUS_TRANSITIONS`, `setContentStatus`), then opens the publish page.
   - The words are shorter, so the button fits on one line on a phone.
   - "Make again" and "Download" sit under it, one below the other on a phone.
4. **The publish page was a dead end for drafts.** It said "mark it ready first" and offered only Back. It now also has **"दाखवायला तयार करा आणि पुढे चला"**, which marks the post ready and shows the publish form.
5. **Voice and music were below the scenes**, after the video button, even though they go into the video. They are now folded inside the video card, right above "व्हिडिओ बनवा", each with its one-line status. The Premium AI video fold is there too.
   - The four lines that said "open it below the scenes" were removed.
   - The note for plans without AI video stays below the scenes.
6. **Each open scene showed too many fields**, including an English AI picture prompt and two rarely changed lists. Each open scene now shows:
   - duration, text on screen, and what to say;
   - the picture;
   - **"या सीनचे अजून पर्याय"**, which holds the scene type, the transition and what to show.
7. **Two tall players once a video existed.** The scene preview is folded under the finished video, with the scene count and length as its status. It opens by itself while there are unsaved changes.
8. **The carousel ‹ › arrows looked like "next slide"** but moved the slide. They are now ← → arrows with the label **"जागा बदला"**. The screen-reader names are unchanged.

Nothing changed in rules, credits, the database, AI calls, rendering, uploads or publishing.

## Code

- New: `components/media/make-steps.tsx` (`MakeSteps`, no hooks, used on server pages and in client editors).
- New: `components/content/go-publish-button.tsx` (`GoPublishButton`):
  - not a draft: a link to the publish page;
  - a draft: `setContentStatus(READY)`, then opens the publish page, or refreshes it.
- Changed:
  - `app/dashboard/content/[id]/page.tsx` (next-step card);
  - `app/dashboard/content/[id]/publish/page.tsx` (draft button);
  - `app/dashboard/content/[id]/storyboard/page.tsx` (voice, music and AI video folds passed into the video card);
  - `components/media/reel-video-panel.tsx` (`status` and `extras` props; the main button is `GoPublishButton`);
  - `components/media/storyboard-editor.tsx` (`hasVideo` prop, steps, folded preview, scene extras fold);
  - `components/media/carousel-editor.tsx` (steps, move label, arrows).
- Words are listed in [COMPETITOR_FEATURES_STAGE_34_MARATHI.md](COMPETITOR_FEATURES_STAGE_34_MARATHI.md): 10 new, 1 changed, 4 removed.
- Tests:
  - unit `tests/unit/competitor-stage-11.test.ts`: the removed lines are gone in all three languages;
  - e2e `media.spec.ts` (next-step card), `reel-video.spec.ts` (voice fold status), `ai-video.spec.ts` (the preview fold is opened once the video exists).

## Phone heights at 360 px (Marathi, measured by the walkthrough)

| Screen | Before | After |
|---|---|---|
| Reel scenes, saved | 1981 px | 2048 px (adds the steps strip) |
| Reel scenes, with a video | 2813 px | 2326 px |
| Carousel editor | 2174 px | 2241 px (adds the steps strip) |

No screen scrolls sideways.

## Checks (2026-12-16)

- lint, typecheck and build pass. Unit tests: 1029/1029.
- e2e on a local Pro server (production database, test users only, test providers):

  | Suite | Result |
  |---|---|
  | media | 8/8 |
  | carousel | 3/3 |
  | reel-video | 3/3 (+1 Premium-only skipped) |
  | ai-video | 2/2 |
  | publishing | 10/10 |
  | content | 7/7 |
  | stage 10 | 3/3 |
  | walkthrough (reel and carousel) | 2/2 |

  ai-video and publishing ran on a temporary Premium subscription for test owner A, which was removed with the test shop.
- Lite server: lite 4/4, stage 1 2/2, stage 13 3/3. media, carousel and reel-video are Pro-server suites (README); on Lite the test owner sees the Pro gate first.
- No test data left: 0 test shops, 0 test subscriptions; checked with SQL.
