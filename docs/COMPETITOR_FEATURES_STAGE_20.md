# Competitor features stage 20 — WhatsApp list of the shop's items

**Status: deployed to production 2026-12-15 (release `46633bf`)** (owner's choice "WhatsApp वस्तूंची यादी (शिफारस)" after the full check of the
whole app). Decisions were made on the owner's standing "dont ask me do on your own" and are listed below; the owner
can ask for any of them to change.

## What changed

The rate card (stage 2) already makes a **picture** of the shop's prices. Many customers in small towns order by
writing on WhatsApp, and a picture cannot be answered line by line. Now:

1. **A new ready tool "WhatsApp वस्तूंची यादी"** (`/dashboard/ready/list`, Lite and Pro, every plan), right after
   "दरपत्रक" on "दुकानासाठी तयार चित्रं".
2. It builds **one numbered WhatsApp message** from the shop's saved products and services and the owner's own price
   words, for example:

   ```
   *श्री गणेश किराणा*
   आजचे भाव (15 डिसेंबर, 2026)

   *वस्तू*
   1. साखर — ₹44/किलो
   2. चहा पावडर
   3. तूरडाळ — ₹140/किलो

   *सेवा*
   4. घरपोच — ₹20

   ऑर्डरसाठी वस्तूचा नंबर आणि किती हवं ते लिहून पाठवा (उदा. 2 - 3).
   संपर्क: 9876543210
   ```

   The customer answers "2 - 3" and the owner knows what they want.
3. The owner picks the heading (the rate card's three: "आजचे भाव" with today's date, "दरपत्रक", "सेवा आणि दर"), ticks
   which items go in ("सगळ्या निवडा" / "सगळ्या काढा"), and can leave out the order line. The preview is exactly what
   is sent.
4. **Send**: "WhatsApp वर पाठवा" (the phone's share menu, else WhatsApp) and "Copy" — to a customer, a group or the
   owner's status. Or **"माझ्या ग्राहकांना पाठवा"**: one "पाठवा" button per customer who agreed (stage 3 list), each
   opening the owner's own WhatsApp with the list and the stop line added; customers who said no are not listed.
5. Prices are changed on the rate card ("भाव बदला"); items in the profile's products step ("वस्तू टाका किंवा बदला",
   which comes back to this page).

## Rules

- **Only the shop's own saved details**: names and price words from `business_offerings` (the owner's words as they
  are; an item without a price shows just its name — no price is made up), the shop's name, phone (else
  village/town, the same `footerLine()` as the rate card) and the open website link (only while the website is
  public and in its paid year, `getOpenWebsiteUrl()`). The fixed words are the approved `ready.list.*` words.
- **In the shop's post language** (`pictureLanguage()`), because customers read it; the screen around it is in the
  owner's language.
- **Numbering**: products first, then services, numbered 1, 2, 3… across both, in the owner's order. The group
  headings "वस्तू" / "सेवा" appear only when both kinds are ticked.
- **WhatsApp marks**: the shop name and group headings are bold (`*…*`); `*`, `_`, `~` and `` ` `` are removed from
  the shop name and the headings so the bold marks always pair up. Item names and prices go exactly as the owner
  wrote them (only extra spaces tidied).
- **Length**: the whole message stays within `ITEM_LIST_MESSAGE_MAX` (3,500 characters) so it still opens from a
  `wa.me` link on a cheap phone, with the stop line; items past it are left out and the page says how many ("आणखी 3
  वस्तू एका मेसेजमध्ये बसल्या नाहीत…").
- **The app sends and stores nothing**: no server write, no Server Action, no AI, no credits, no WhatsApp API. The
  "पाठवलं" ticks of the customer list are kept on the phone only (`ds-list-sent`, removed on Log out with the other
  customer-page ticks, `LOG_OUT_PREFIXES`).
- Messages to customers always end with the stop line (`customerListText()` = list + `customers.send.optOutLine`), and
  the send list keeps its caution ("फक्त 'हो' म्हणणाऱ्यांनाच पाठवा, आणि फार वेळा नाही").

## Decisions (owner's standing go-ahead)

- **A text list, not another picture** — the rate card already makes the picture; the list is the part customers can
  answer with a number, and it is small on slow nets.
- **Next to the rate card on the ready tools** (not a new tab), so owners find it where their prices already are.
- **The order line is on by default** and can be turned off for a status or a group.
- **No new database column or table** — the list is made fresh from the saved items each time; nothing new to keep
  private.

## Code

- `lib/ready/item-list.ts` (pure): `buildItemList()`, `itemLine()`, `defaultListSelection()`, `customerListText()`.
- `lib/config/ready.ts`: `READY_TOOLS` gets `list` (second), `ITEM_LIST_MESSAGE_MAX`.
- `app/dashboard/ready/list/page.tsx` (server: the owner's shop, items, open website, customers who still want
  messages) and `components/ready/item-list-maker.tsx` (client: heading, ticks, preview, share/copy, customer list).
- `components/ready/ready-tiles.tsx` (tile icon), `lib/profile/journey.ts` (return target `list`),
  `lib/drafts/store.ts` (`ds-list-sent` removed on Log out).

## Words

22 new — [COMPETITOR_FEATURES_STAGE_20_MARATHI.md](COMPETITOR_FEATURES_STAGE_20_MARATHI.md).

## Checks (2026-12-15)

- lint, typecheck, unit 825/825 (new `tests/unit/competitor-stage-20.test.ts`, 16 tests: numbering across products
  and services, groups only when both, no invented prices, empty lines left out, WhatsApp marks removed, the length
  limit and how many were left out, the stop line and `wa.me` link, the tile next to the rate card, the return target, Log
  out, no AI/credits/server writes, every word in three languages with the same placeholders, and customer lines
  never promising free, discount, offer, payment or delivery), build pass.
- e2e `tests/e2e/competitor-stage-20.spec.ts` (4 tests: the tile and the empty state, the full list with untick,
  heading, order line, copy and the customer send link with the stop line, another owner sees nothing of it,
  signed-out redirect) on a local server: **Pro 11/11** and **Lite 11/11** together with the stage 2 ready pictures;
  stages 3, 4 and 15 on Lite 15 passed (+1 skipped, needs the Contact Picker).
- Phone check 360 px in Marathi, Hindi and English: the tile, the list and the customer card fit, no sideways
  scrolling.
- Production after the deploy: health `46633bf`; `/dashboard/ready/list` asks for sign-in; stage 20 + stage 2 e2e on
  production (Lite on) 11/11 passed; no new runtime errors; no test data left (checked with SQL).
