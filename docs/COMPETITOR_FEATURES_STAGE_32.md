# Competitor features stage 32 — "जत्रा / उत्सव ऑफर" (local fair offer)

**Status: deployed to production 2026-12-16 (release `065342b`; production e2e stages 32 + 5 5/5, test data cleaned up, no runtime errors).** From the owner's report
"DukaanSathi + Synqora: अंतिम अहवाल" (feature 11, "जत्रा, उत्सवानुसार offer सूचना"), the owner's choice of all four
next items ("a b c d", 2026-12-16), item c. Built on the owner's standing "dont ask me do on your own"; the decisions
below can be changed on the owner's word.

## Why

The festival offer (stage 5) knows only the checked national/regional calendar (`lib/config/festivals.ts`). A
village shop sells most around its own events — the gaon jatra, a yatra, a temple utsav, a weekly or yearly bazaar —
which no calendar knows and whose dates change every year. The app must not guess them (no invented facts), so the
owner notes them, and the app reminds and prepares the offer at the right time.

## What changed

- A new page **"जत्रा / उत्सव ऑफर"** (`/dashboard/customers/jatra`, Lite and Pro, every plan), reached from a card on
  "माझे ग्राहक" (highlighted, with the name and "n दिवस बाकी", when one is near) and from the festival offer page.
- **Note a fair**: the name in the owner's own words (2–40 letters, spaces tidied), the first day and, for a
  longer event, the last day (at most 15 days). Only events that are not over and start within a year. At most
  20 noted at a time (events that are over stop counting and are no longer shown). The same name on the same day
  can be noted only once. The owner can remove one (with "हो, काढा" to confirm).
- **The offer**: from 7 days before the first day (`FESTIVAL_OFFER_DAYS_BEFORE`, as for festivals) until the last
  day, the page shows the same offer maker as "सणाची ऑफर" (stage 5): the owner types the offer once; it goes word for
  word on the wish picture ("{event} निमित्त हार्दिक शुभेच्छा", post and status sizes, shared or downloaded as
  `…-jatra-offer.jpg`) and into the message (wish + the owner's words + shop name + the stop line), sent one customer
  at a time from the owner's own WhatsApp through `wa.me`, only to customers who still want messages. Without an
  offer nothing can be sent. Group and "away" chips work as on the other send lists.
- **Home** (Lite and Pro): a card "जत्रा / उत्सवाची ऑफर" only while a noted event is in its window, linking straight
  to it (`?e=<id>`).
- The list shows each event's days and either "ऑफर तयार करता येते • 3 दिवस बाकी / आज / सुरू आहे" or "ऑफर n दिवसांनी
  तयार करता येईल".
- Privacy page: "Your business" now says the local fairs and festivals you note (only their name and days).

## Decisions taken (owner can change any of them)

- **The app never suggests a fair, a date or an offer**: no ready list of jatras (dates differ by village and
  year). Only the owner's own words.
- **Same 7-day window and same offer maker as festivals**, so the owner learns one way of working.
- **No yearly repeat**: a fair is noted for its days this year; next year the owner notes it again (dates move with
  the Marathi calendar). Over events simply drop off the list.
- Limits: 15 days per event, 20 events ahead, a year ahead. These are database rules, mirrored in
  `lib/config/local-events.ts` (unit test).
- The offer words and "sent" ticks stay on the phone only (`ds-jatra-offer-…`, `ds-jatra-offer-sent`; removed on
  Log out with the other customer-page keys).

## Security and data

- Table `public.local_events` (migration `20261216115558_local_events.sql`): id, business_id, owner_id (default
  `auth.uid()`), name, starts_on, ends_on, created_at. Composite foreign key `(business_id, owner_id)` →
  `businesses(id, owner_id)` so a row can only point at the owner's own shop; cascade on delete.
- Checks: name 2–40 letters, trimmed, no double spaces or line breaks; first day from 2020; last day not before the
  first and at most 14 days after it. Guard trigger: not over, start at most 366 days ahead. Statement trigger: at
  most 20 events not over per shop. Unique (business, name, first day).
- RLS: owners read, insert and delete only their own rows (`auth.uid() = owner_id`); no update (remove and note
  again). `anon` has nothing; trigger functions are not executable by `anon`/`authenticated`.
- Written only through `addLocalEventAction` / `removeLocalEventAction` (`app/dashboard/customers/jatra/actions.ts`):
  the session is checked, Zod `localEventAddSchema` / `localEventIdSchema`, rate limit `local_event` (30 per 10
  minutes), `lib/services/local-events.ts` (owner from the session; database refusals mapped to friendly words; only
  error codes logged).
- Nothing is sent by the app, no WhatsApp API, no AI, no credits, nothing to Synqora.

## Files

- `supabase/migrations/20261216115558_local_events.sql`, `supabase/tests/database/local_events.test.sql` (25 tests),
  `types/database.ts`.
- `lib/config/local-events.ts` — path and limits.
- `lib/customers/local-events.ts` — `cleanEventName()`, `eventRangeProblem()`, `upcomingEvents()`,
  `eventsForOffer()`, `eventWhen()`, `lastStartDay()` (pure).
- `lib/validation/local-events.ts`, `lib/services/local-events.ts`, `lib/data/local-events.ts`.
- `app/dashboard/customers/jatra/page.tsx`, `actions.ts`; `components/customers/local-event-forms.tsx`,
  `components/customers/local-event-home-card.tsx`.
- `components/customers/festival-offer-maker.tsx` — optional `pickLabel`, `draftPrefix`, `sentKey`, `fileKind`
  (festival behaviour unchanged).
- `app/dashboard/customers/page.tsx`, `app/dashboard/customers/festival/page.tsx`, `app/dashboard/page.tsx`,
  `components/lite/lite-home.tsx` — the links and the Home card.
- `lib/config/rate-limits.ts` (`local_event`), `lib/drafts/store.ts` (`ds-jatra-`), `lib/ready/facts.ts`
  (`jatra-offer` file name), `app/privacy/page.tsx`.
- Words `jatra.*` (en, mr, hi): [COMPETITOR_FEATURES_STAGE_32_MARATHI.md](COMPETITOR_FEATURES_STAGE_32_MARATHI.md).

## Checks (2026-12-16)

- Migration applied to production (`local_events`); pgTAP `local_events.test.sql` 25/25 (remote runner); security and
  performance advisors: nothing new.
- lint, typecheck, build pass; unit 1016/1016; `tests/unit/competitor-stage-32.test.ts` 20/20 (limits = migration,
  refusal mapping, grants, words and numbers, the pure library, the message frame, the schema, the page rules).
- e2e on a local Pro server: `competitor-stage-32` 4/4; stages 5, 3, 29, 30 again (15 passed, 2 skipped that need a
  fixed date). Local Lite server: stage 32 4/4, stages 3 + 29 12/12, 30 2/2, 5 1/1.
- Production (release `065342b`): e2e stages 32 + 5 5/5 (2 skipped that need a fixed date); e2e shops, customers,
  crops and fairs left: 0; no Vercel runtime errors.
- Phone 360 px in Marathi: the page with an event near (picture "खंडोबा यात्रा निमित्त हार्दिक शुभेच्छा"), a long
  name, the Home card and the "माझे ग्राहक" card.
