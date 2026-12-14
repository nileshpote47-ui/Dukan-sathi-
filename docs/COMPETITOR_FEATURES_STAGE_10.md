# Competitor features — stage 10: reply to Google reviews (2026-12-13)

Owner's choice (2026-12-13), from the "Next" list: "Google review ला उत्तर". The owner's standing instruction was
"dont ask me do on your own", so these decisions were made in the app's existing style and are written down here
for the owner to change at any time:

- **The owner pastes the review; the owner posts the reply.** DukaanSathi cannot read or answer Google reviews by
  itself (the Google Business Profile API is not approved for us), so the app never pretends to. The owner copies
  a review from Google Maps, pastes it, and gets a reply to copy back. Steps on the screen say where to paste it.
- **One AI post credit per reply**, like "लिहायला मदत करा" in the profile. It uses the same monthly AI posts as the
  plan; when they are used up the screen says so and the button is off. Nothing is charged if AI fails.
- **Lite and Pro, every plan.** Lite: माझं दुकान → "Google review ला उत्तर". Pro: My Dukaan sections. Also linked
  from "ग्राहकांना review मागा" (ready tools).
- **What AI may use:** only the pasted review, the stars and customer name if the owner gives them, and the shop's
  saved name, kind, town and phone. Happy review → thank and invite back. Unhappy review (1–3 stars or unhappy
  words) → say sorry, never argue, invite them to talk; the shop's phone is added only then. It never invents
  offers, discounts, refunds or promises, never asks the customer to change the review or offers anything for it,
  never repeats personal details from the review, and never mentions AI or DukaanSathi. The reply ends with the
  shop's name.
- **Reply language:** the owner's app language by default; Marathi, Hindi or English can be picked (folded under
  "नाव आणि भाषा (ऐच्छिक)", with the customer's name).
- **Nothing is stored or logged.** The review and the reply live only on the owner's screen. The reply box can be
  changed before copying.

Words: [COMPETITOR_FEATURES_STAGE_10_MARATHI.md](COMPETITOR_FEATURES_STAGE_10_MARATHI.md) (24 new, 0 changed).

## How it works

1. **AI entry point** — `writeReviewReply()` (`services/ai/service.ts`, request capped at 4,000 characters; logs
   only the type and timing) → provider `writeReviewReply()`:
   - Gemini (`services/ai/providers/gemini.ts`): JSON output `{ reply }`, temperature 0.5, at most 512 tokens.
   - Mock (`AI_PROVIDER=mock`): a fixed thank-you or sorry line in the requested language, the phone only for 1–3
     stars, `[mock:fail]` in the review simulates an outage.
   - Prompt only in `services/ai/prompts.ts` (`REVIEW_REPLY_RULES`, `buildReviewReplyPrompt()`): the shop is an
     OWNER TEXT block and the review a CUSTOMER TEXT block; both are data, not instructions.
   - Output only through `normalizeReviewReply()` (`services/ai/output.ts`): one plain line, markdown and `#`
     removed, under 600 characters; an empty or broken answer is an AI error.
2. **Server Action** — `writeReviewReplyAction()` (`app/dashboard/review-reply/actions.ts`): Zod
   `reviewReplySchema` (review 3–2,000 characters, stars 1–5 or none, name up to 60, language mr/hi/en), the shop
   resolved on the server (onboarded only), then `withUsage('ai_text_generation', { type: 'review_reply' })`:
   reserve → write → commit, or release on failure. No retries. Only the error code is logged.
3. **Page** — `/dashboard/review-reply` (`app/dashboard/review-reply/page.tsx`, not `proOnly()`):
   `ReviewReplyForm` (`components/review-reply/review-reply-form.tsx`): review box, five star chips on one row,
   folded name and language, one main button, the cost line; then the editable reply, Copy, "Google Maps वर उघडा"
   (only when the shop's Google Maps link is saved, `googleLink()`), and three steps.
4. **Navigation** — `nav.reviewReply` in `DASHBOARD_NAV` (group "reach", a My Dukaan section), `liteTabFor()` puts
   it under माझं दुकान, a row in `LiteMyDukaan`, and a link on `/dashboard/ready/review`.
5. **Rules** — CLAUDE.md's AI rule names `writeReviewReply()` and its only caller.

## Checks (2026-12-13)

- Unit: `tests/unit/competitor-stage-10.test.ts` (18): prompt rules and data blocks, output cleaning and limits,
  mock replies and outage, form input, navigation in Lite and Pro, no `proOnly()`, one AI credit and nothing
  stored or logged, the link from the ask page, CLAUDE.md, words in all three languages.
- e2e: `tests/e2e/competitor-stage-10.spec.ts` (3), local server with `AI_PROVIDER=mock`, passed in Pro and in Lite
  (`LITE_MODE=on`): My Dukaan → reply page; empty review → message, no credit; 2 stars + name → sorry reply with
  the shop's phone, one AI post used and nothing left reserved; the reply can be changed and copied (clipboard
  checked); 5 stars in Marathi → thank-you reply, one more AI post; AI outage → friendly message, AI post given
  back; the ask-for-reviews page leads to the reply page in Marathi.
- Phone check 360 px mr/hi/en (empty, filled, reply): no sideways scrolling, every button and link at least 44 px,
  the five stars on one row.
