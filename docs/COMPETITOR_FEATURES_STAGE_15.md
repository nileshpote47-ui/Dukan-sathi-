# Competitor features stage 15 — keep what the owner wrote when the net drops

**Status: deployed to production 2026-12-14 (release `dfe525a`)** (owner's choice "Net गेलं तरी लिहिलेलं जपणं (शिफारस)", the first of the three
picked on 2026-12-14: then "Website ला किती लोक आले" and the Synqora plan). Decisions were made on the owner's standing
"dont ask me do on your own" and are listed below; the owner can ask for any of them to change.

## What changed

Village internet drops often. Before this stage, a dropped net while writing could lose the owner's words: a tap on
"बनवा" or "पुढे" with no net threw the page onto the error screen, and a reload emptied the box.

1. **Words are kept on the phone while the owner types**, in three boxes:
   - Create's writing box ("काय पोस्ट करायचं आहे?"),
   - the shop description in "माझ्या दुकानाची माहिती",
   - the customer's review on "Google review ला उत्तर" (only for the open tab, see below).
   After a reload, a closed app or a dropped net the words come back, with the line
   "मागच्या वेळी या फोनवर लिहिलेलं परत आणलं." and a "काढून टाका" button.
   (The customer offer and festival offer messages already kept their words since stages 3 and 5.)
2. **"नेट नाही" bar**: while the phone has no network, a dark bar over the top of the screen says
   "आत्ता नेट नाही. नेट येईपर्यंत काहीही पाठवता येणार नाही."; when the net comes back it says "नेट परत आलं." for a
   few seconds. Under the three boxes: "तुम्ही लिहिलेलं या फोनवर जपून ठेवलं आहे."
3. **A tap with no net sends nothing and says so**: "बनवा" (Create), "उत्तर लिहा" (review reply), "लिहायला मदत करा"
   and "पुढे" on every profile screen now show "नेट नाही, म्हणून काहीही पाठवलं नाही. सगळं इथेच आहे: नेट आलं की पुन्हा
   दाबा." instead of the error screen. No credit is used, and nothing is half-saved.
4. **The error screen says "no internet"** when the phone is offline ("आत्ता नेट नाही. नेट चालू आहे का ते पाहा आणि पुन्हा
   प्रयत्न करा.") instead of "this page could not be loaded".

## Decisions (owner's standing go-ahead)

- **Kept only in the owner's own browser**, never on our servers: nothing new is sent, stored or logged. The words go to
  the server only on the owner's own tap, exactly as before.
- **Per shop** (`ds-draft:<box>:<shop id>`), so two owners on one phone never see each other's words.
- **The customer's review is kept only for the open tab** (session storage): a reload brings it back, closing the tab
  forgets it, and it is forgotten once the reply is written. The customer's name and the AI reply are not kept. Reason:
  the review is someone else's words (stage 10 rule: never stored).
- **Removed when done**: Create forgets the words once the draft is made; the description once the step is saved.
- **Log out removes everything kept on the phone**: the three boxes, and also the customer pages' offer words and
  "पाठवलं" ticks from stages 3–5 (they were not removed before), so the next person on a shared phone sees none of it.
- **Nothing is queued or sent automatically when the net returns** — the owner taps again. Sending by itself later
  could spend a credit the owner did not expect.
- **When "Edit" on today's idea opens Create**, the idea's words win over older kept words.
- No offline pages (no page caching in the service worker): pages still need the net to open.

The privacy policy has a new paragraph ("On your own phone") saying exactly this.

## Words

7 new — [COMPETITOR_FEATURES_STAGE_15_MARATHI.md](COMPETITOR_FEATURES_STAGE_15_MARATHI.md).

## Checks (2026-12-14)

- lint, typecheck, unit (new `tests/unit/competitor-stage-15.test.ts`, 14 tests: words, the browser store and blocked
  storage, log out, `trySend()` offline / failed / answered, the screens' wiring), build.
- e2e (new `tests/e2e/competitor-stage-15.spec.ts`, Playwright's offline switch; nothing is ever sent): Create keeps the
  words through a reload, the bar shows, "बनवा" offline sends nothing (no Server Action request, no post made), "नेट परत
  आलं", "काढून टाका" empties the box; the review is kept in its tab only (a new tab is empty) and nothing is sent
  offline; the profile description is kept and nothing is saved offline (Lite); Marathi words. Pro 3 passed (+1 Lite
  only), Lite 4 passed (Create is Pro only).
- Regression on a local server with the test providers: Pro — stages 10 and 14, experience, ai, content (26 passed);
  Lite — stages 10, 14, 15 and the Lite profile journey (13 passed).
- Phone check at 360 px in mr/hi/en: no sideways scrolling; the bar is 60 px over the green header; "काढून टाका" 44 px.

## Files

- New: `lib/drafts/store.ts` (the browser store, moved out of `components/customers/send-list.tsx`, plus
  `draftKey()`, `removeStored()`, `clearDrafts()`), `lib/drafts/use-draft.ts`, `lib/net/online.ts` (`useOnline()`,
  `trySend()`), `components/layout/offline-bar.tsx`, `components/ui/draft-note.tsx`, this doc, the words doc, the tests.
- Changed: `components/dashboard/composer.tsx`, `app/dashboard/create/page.tsx`,
  `components/review-reply/review-reply-form.tsx`, `app/dashboard/review-reply/page.tsx`,
  `components/profile/description-step.tsx`, `components/profile/use-step-save.ts`, `app/profile/[step]/page.tsx`,
  `app/dashboard/layout.tsx`, `app/profile/layout.tsx`, `components/layout/dashboard-nav.tsx` (log out),
  `components/layout/route-error.tsx`, `components/customers/{send-list,offer-sender,festival-offer-maker}.tsx`
  (imports only), `lib/i18n/error-words.ts`, `lib/i18n/messages/{en,mr,hi}.ts`, `app/privacy/page.tsx`, `CLAUDE.md`.

## Production (2026-12-14)

Health `dfe525a`; stage 15 e2e on production with Lite on: 3 passed, 1 skipped (Create is Pro only; nothing was sent);
no runtime errors; test data removed (checked with SQL).
