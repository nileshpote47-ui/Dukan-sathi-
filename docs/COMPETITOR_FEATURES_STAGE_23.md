# Competitor features stage 23 — ask for a Google review, one tap at a time

**Status: deployed to production 2026-12-15 (release `7482037`).** From the owner's report "DukaanSathi + Synqora: अंतिम
अहवाल" (P1 plan, features 12 "Google review मागा" and 38 "समाधानी ग्राहकांना review link"), built on the owner's
standing "dont ask me do on your own". The decisions below can be changed on the owner's word.

## What changed

"ग्राहकांना review मागा" (`/dashboard/ready/review`, Lite and Pro, every plan; also a new "Google review मागा" card on
"माझे ग्राहक") already had a ready WhatsApp message with the shop's saved Google review link. Now, under the message:

1. **A rule note:** "सगळ्या ग्राहकांना सारखंच विचारा. फक्त खूश ग्राहकांनाच मागू नका आणि review साठी काहीही देऊ
   नका: असे review Google काढून टाकू शकतं."
2. **"आत्ता आलेल्या ग्राहकाला पाठवा"** — the owner types the customer's mobile number at the counter and taps "या
   नंबरवर पाठवा": WhatsApp opens on the owner's phone with the message for that number; the owner presses Send there.
   A number that is not an Indian mobile shows "10 अंकी भारतीय मोबाईल नंबर टाका." and the button stays off. The box
   empties after the tap, ready for the next customer.
3. **"माझ्या ग्राहकांना पाठवा"** — the customers in "माझे ग्राहक" who still want messages, each with a "पाठवा" button
   (the same list as offers: group chips, "2 पैकी 1 झाले", ticks kept on the phone). With no customers yet the box says
   so and links to "माझे ग्राहक".

The message box stays editable; whatever the owner leaves there is what every customer gets. The setup journey's
Review QR step keeps the plain message (no customer list).

## Google's rule (why the words changed)

Google's contribution policy forbids "discouraging or prohibiting negative reviews, or selectively soliciting positive
reviews from customers" and any incentive for a review; such reviews can be removed. The old words asked for exactly
that ("समाधानी ग्राहकांना पाठवा", "आमची सेवा आवडली असेल तर कृपया Google वर review द्या", "खूश ग्राहकांना
रिव्ह्यूचा मेसेज पाठवा"). They are now neutral in English, Marathi and Hindi:

- the message asks every customer for their experience ("तुमचा अनुभव Google वर review देऊन सांगा");
- the help lines say "ग्राहकांना पाठवा" without "satisfied/happy";
- the nearby-shops tip says "ग्राहकांना रिव्ह्यूचा मेसेज पाठवा".

A unit test fails if those words ever say happy/satisfied/"if you liked" again, or offer anything in the message.

## Rules

- Sent only from the owner's own WhatsApp through `wa.me` links, one customer at a time; the app sends nothing
  itself (no WhatsApp API), stores nothing on the server, uses no AI and no credits, and calls no Google API.
- The typed number lives only in the open page: never written to the phone's storage, the server or the logs
  (`reviewSendLink()` in `lib/ready/review-ask.ts`, using `normalizeIndianMobile()`).
- Only customers who still want messages get a send button (opted-out customers are filtered on the server).
- No STOP line is added: a review request is not an offer, and every customer gets the same words.
- The "झाले" ticks are a per-phone convenience (`ds-review-sent`), removed on Log out (`LOG_OUT_PREFIXES`).

## Decisions (owner's standing go-ahead)

- **Neutral words, not "happy customers"** — required by Google's policy; the owner can still edit the message before
  sending, and the page reminds them of the rule.
- **Typed number not saved** — a walk-in customer has not agreed to offers; saving them would need the consent of
  "माझे ग्राहक". The owner can add them there if the customer agrees.
- **Indian mobiles only for the typed number** — the same rule as sign-in; customers from the list keep any number
  they were saved with.
- **No combined QR stand, no automatic sending** — left for later stages (the report's feature 3) and never automatic.

## Code

- `lib/ready/review-ask.ts` (pure): `REVIEW_SENT_KEY`, `reviewSendLink()`.
- `components/ready/review-message.tsx`: the rule note, the counter box and the customer list (with `customers`).
- `app/dashboard/ready/review/page.tsx`: loads the shop's customers (opted-out filtered) for the list.
- `app/dashboard/customers/page.tsx`: the "Google review मागा" card. `lib/drafts/store.ts`: `ds-review-sent` added to
  `LOG_OUT_PREFIXES`.
- Words: 11 new and 4 changed keys in English, Marathi and Hindi —
  [COMPETITOR_FEATURES_STAGE_23_MARATHI.md](COMPETITOR_FEATURES_STAGE_23_MARATHI.md).

## Tests

- Unit `tests/unit/competitor-stage-23.test.ts` (11): every way of typing an Indian mobile, wrong numbers, the message
  as left; no review-gating or incentive words in any language; the rule words; every new word in mr/hi; the customers
  card; Log out; no AI/credit/server write/storage of the number; the setup step unchanged.
- e2e `tests/e2e/competitor-stage-23.spec.ts` (4, Pro and Lite): the customers card and the no-link state; the rule,
  a wrong then a right number, WhatsApp opened with the message, the box cleared and nothing stored, the empty list;
  two customers who agreed (one who said no is hidden), the owner's own words, no STOP/offer, the tick kept after a
  reload; the Marathi page.
- Updated: `tests/e2e/competitor-stage-8.spec.ts` (the nearby tip's new words).
