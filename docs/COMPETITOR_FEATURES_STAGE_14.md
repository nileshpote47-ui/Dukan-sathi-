# Competitor features stage 14 — read the Google review aloud

**Status: deployed 2026-12-14 (release `7b2b71c`)** (owner's choice "Review reply ला बोलून review टाकणं", the last of the three
picked on 2026-12-14). Decisions were made on the owner's standing "dont ask me do on your own" and are listed below;
the owner can ask for any of them to change.

## What changed

On "Google review ला उत्तर" (`/dashboard/review-reply`, Lite and Pro, stage 10) the owner no longer has to copy and
paste the customer's review. Under the review box there is now the same microphone as on Create:

1. Tap the microphone and read the review aloud.
2. The phone's own speech typing writes the words into the review box, after anything already typed or pasted
   (so a long review can be read in parts: tap again and continue).
3. Tap "उत्तर लिहा" as before.

Next to the microphone: **"वाचायची भाषा"** — मराठी / हिंदी / English. The app's language is chosen at first; a
customer who wrote in English can be read in English. This is only the language the phone listens for; the language
of the reply stays its own choice (folded under "नाव आणि भाषा").

## Decisions (owner's standing go-ahead)

- **Same microphone as Create** (`VoiceButton`, the phone's Web Speech typing); no new voice service, no recording,
  no credit. Only the text in the box is sent, and only when the owner taps "उत्तर लिहा" (one AI post credit, as
  before). The review and the reply are still never stored or logged.
- **The microphone shows only on phones that can do speech typing** (`useSpeechSupported()`); on others the page is
  exactly as before (paste still works everywhere).
- **A separate reading language**, because reviews are often in English while the owner's app is in Marathi.
- The box keeps its limit (`REVIEW_TEXT_MAX`): spoken words beyond it are cut off.

No rule, action, credit or saved data changed (CLAUDE.md's review-reply rule now says the review may be read aloud).

## Words

2 new — [COMPETITOR_FEATURES_STAGE_14_MARATHI.md](COMPETITOR_FEATURES_STAGE_14_MARATHI.md).

## Checks (2026-12-14)

- lint, typecheck, unit (new `tests/unit/competitor-stage-14.test.ts`), build.
- e2e (new `tests/e2e/competitor-stage-14.spec.ts`, with a fake speech recogniser — no real voice): words added after
  what is typed, in the chosen language (`en-IN`, then `mr-IN`), the reply's language untouched, a reply written from
  the spoken review; no microphone on a phone without speech typing; Marathi words and Marathi chosen for a Marathi
  owner. Stage 10's test now picks the reply language inside its own group.
- Phone check at 360 px in mr/hi/en: no sideways scrolling, microphone 48 px, language buttons 44 px high.

## Files

- Changed: `components/review-reply/review-reply-form.tsx`, `components/create/voice-button.tsx`
  (`useSpeechSupported()`), `lib/i18n/messages/{en,mr,hi}.ts`, `tests/e2e/competitor-stage-10.spec.ts`, `CLAUDE.md`.
- New: this doc, the words doc, `tests/unit/competitor-stage-14.test.ts`, `tests/e2e/competitor-stage-14.spec.ts`.
