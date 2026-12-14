# Competitor features stage 13 — app speed on cheap Android phones and slow internet

**Status: deployed 2026-12-14 (release `afd621c`)** (owner's choice "App चा वेग: स्वस्त Android + कमी net", the second of the
three picked on 2026-12-14; "Review reply ला बोलून review टाकणं" comes next). Decisions were made on the owner's
standing "dont ask me do on your own" and are listed below; the owner can ask for any of them to change.

## What was slow (measured first, before any change)

Measured on a local production build with Chrome's network and CPU slow-down (a cheap phone: 4× slower CPU), signed in
as a Marathi test shop:

1. **Every page downloaded all three languages.** One 703 KB script (156 KB compressed) held the English, Marathi and
   Hindi words together, on every page, even the sign-in page. Three files pulled it in: the language provider, the
   error page and the AI field labels.
2. **Every page's HTML carried the whole Marathi dictionary again** (about 56 KB compressed), because the layouts
   passed the words from the server to the browser. Pages were 67–80 KB before any picture or script.
3. **The form checker (zod, 32 KB compressed) was on every page**, only because the form error helper lived in the same
   file as the checks.
4. **Fonts: 323 KB in Marathi** (Mukta + Baloo 2) before the page settled, on the first visit.

## What changed

- **One language file, only the owner's.** The browser now downloads just the owner's language (Marathi ~58 KB,
  Hindi ~58 KB, English ~46 KB compressed) as its own file, kept in the phone's cache for later visits
  (`I18nProvider`, `lib/i18n/provider.tsx`). The words are no longer copied into each page's HTML; layouts pass only
  the language. Marathi and Hindi are complete (checked by a unit test), so nothing falls back to English.
- **No dictionary in browser code.** The translator without words moved to `lib/i18n/translate.ts`; the error page
  uses four built-in English words only when the language is not loaded yet, and otherwise **now shows in the
  owner's language** (before it was always English). AI field labels use a fixed list of keys instead of the English
  dictionary.
- **Form checker only where there are forms.** `decodeMessage()` moved to `lib/validation/messages.ts` (no zod), so
  pages without a form no longer download zod.
- **Fonts after the page, on slow internet.** On a normal connection nothing changes: Mukta and Baloo 2 as before.
  On a slow one (2G/3G or Data Saver, as the phone reports it) the **first visit uses the phone's own fonts**, and the
  brand fonts are downloaded quietly when the page is idle (`FontWarmup`); from the next visit they are used from the
  phone's cache. The page never changes its font while the owner reads it (`FONT_CHOICE_SCRIPT`, `lib/fonts.ts`,
  `html.brand-fonts`).

No rule, action, credit or saved data changed; no word was added or changed.

## Results (local production build, the same seeded shop, before → after)

Slow internet (3G-like: 400 ms delay, 50 KB/s, 4× slower CPU), **first visit**:

| Page | Page ready (load) | Main content shown (LCP) | HTML size | Scripts | Fonts |
|---|---|---|---|---|---|
| Sign-in | 13.0 → 5.8 s | 7.5 → 4.6 s | 53 → 7 KB | 355 → 215 KB | 158 → 0 KB |
| Home | 18.1 → 8.4 s | 8.0 → 4.0 s | 79 → 24 KB | 371 → 241 KB | 323 → 20 KB |
| Create | 18.9 → 9.3 s | 3.6 → 2.4 s | 71 → 17 KB | 388 → 291 KB | 338 → 20 KB |
| Poster | 18.2 → 7.9 s | 12.1 → 5.2 s | 72 → 15 KB | 374 → 245 KB | 323 → 0 KB |
| Publish | 18.3 → 7.8 s | 7.4 → 1.9 s | 68 → 13 KB | 368 → 239 KB | 323 → 20 KB |
| My Dukaan | 17.5 → 8.0 s | 12.8 → 4.2 s | 80 → 20 KB | 332 → 235 KB | 323 → 20 KB |
| Ready pictures | 17.0 → 7.5 s | 3.4 → 1.6 s | 69 → 13 KB | 325 → 228 KB | 323 → 20 KB |
| Calendar | 17.1 → 7.6 s | 3.5 → 1.9 s | 69 → 16 KB | 329 → 232 KB | 323 → 20 KB |

(The "20 KB" of fonts is the quiet download for the next visit starting while the measurement still ran.)

Slow internet, **daily use** (files already in the phone's cache), page ready:
Home 3.9 → 3.1 s, Create 3.3 → 1.8 s, Poster 3.5 → 1.8 s, Publish 2.9 → 1.4 s, My Dukaan 3.5 → 1.9 s,
Ready pictures 2.9 → 1.3 s, Calendar 3.3 → 1.7 s.

Normal phone internet (150 ms, 200 KB/s, 4× slower CPU): first visits about 5.3 → 4.3 s; daily use e.g.
Home 4.1 → 2.7 s, Poster 2.2 → 1.3 s, Calendar 2.3 → 1.2 s.

Not changed: moving from one page to another after a tap (Home → Create took 1.5–2.5 s in both builds) is mostly the
server preparing the page; this stage did not change it and does not claim to.

## Production (Lite on), the same test before → after the deploy

Slow internet, first visit:

| Page | Page ready (load) | Main content shown (LCP) | HTML size | Fonts |
|---|---|---|---|---|
| Sign-in | 13.5 → 6.1 s | 6.8 → 4.9 s | 53 → 6 KB | 158 → 0 KB |
| Home | 17.9 → 8.0 s | 6.7 → 1.8 s | 75 → 13 KB | 323 → 0 KB |
| Ready pictures | 16.9 → 7.7 s | 2.4 → 1.4 s | 72 → 10 KB | 323 → 0 KB |
| Customers | 18.1 → 9.2 s | 2.7 → 1.6 s | 74 → 11 KB | 323 → 0 KB |
| My Dukaan | 17.1 → 8.1 s | 7.2 → 2.0 s | 74 → 12 KB | 323 → 0 KB |

Slow internet, daily use: Home 3.0 → 1.5 s, Ready pictures 2.2 → 1.0 s, Customers 2.8 → 1.5 s, My Dukaan 2.2 → 1.1 s.
Normal phone internet: sign-in 6.3 → 3.4 s; other first visits about 5 → 4.5 s (the brand fonts still load there, as
before).

## Decisions (owner's standing go-ahead)

- **Phone's own fonts on the first slow visit.** The owner sees words sooner instead of waiting for 323 KB of fonts;
  Marathi in the phone's font is clear on Android. From the next visit the brand fonts are back.
- **Marathi and Hindi must stay complete.** The browser no longer has English to fall back on, so a unit test fails if
  a Marathi or Hindi word is missing.
- **The error page in the owner's language** (it was always English before).

## Checks (2026-12-14)

- lint, typecheck, unit (new `tests/unit/competitor-stage-13.test.ts`: complete languages, no dictionary in browser
  code, the font choice script for 4G / 3G / 2G / Data Saver / blocked storage), build.
- e2e (new `tests/e2e/competitor-stage-13.spec.ts`): Home in Marathi downloads only the Marathi words and has no
  dictionary in its HTML; normal connection uses Mukta at once; slow connection uses the phone's fonts first, downloads
  the brand fonts at idle and uses them after a reload.
- All e2e suites on a local server with the test providers, in Pro and in Lite (see the ledger for counts).

## Files

- New: `lib/i18n/translate.ts`, `lib/i18n/error-words.ts`, `lib/validation/messages.ts`, `lib/fonts.ts`,
  `components/layout/font-warmup.tsx`, `tests/unit/competitor-stage-13.test.ts`,
  `tests/e2e/competitor-stage-13.spec.ts`, this doc and the words doc.
- Changed: `lib/i18n/index.ts`, `lib/i18n/provider.tsx`, `components/providers.tsx`, `app/layout.tsx`,
  `app/globals.css`, the dashboard, sign-in, profile and admin layouts, `app/onboarding/page.tsx`,
  `components/layout/route-error.tsx`, `components/ai/ai-field-label.ts`, `lib/validation/fields.ts`, the client files
  that import `decodeMessage`, `CLAUDE.md`.
