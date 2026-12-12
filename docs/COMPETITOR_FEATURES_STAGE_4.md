# Competitor features — stage 4: join-for-offers QR and customer birthdays (2026-12-12)

Owner's request (2026-12-12): "QR आणि वाढदिवस, दोन्ही घे". Their decisions (2026-12-12, each the recommended option):
- The birthday wish has **no STOP line**, only the wish ("नको, फक्त शुभेच्छा").
- The wish picture is **one picture for everyone, without the customer's name** ("नाव नको, एकच चित्र").
- **No birth year**: day and month only ("नको, फक्त दिवस आणि महिना").
- The reminder is **on the day only, on Home** ("त्याच दिवशी Home वर"). The birthdays page also lists the next 7 days.

Migration `20261212162529_competitor_stage_4.sql` (two columns and three checks; **applied to production on
2026-12-12** after the owner's yes, "ho"). Marathi words, **approved by the owner on 2026-12-12** ("ho"):
`docs/COMPETITOR_FEATURES_STAGE_4_MARATHI.md` (58 new, 1 changed). No AI, no credits, no new vendor and no new public
key. Nothing is sent by the app.

## 1. "ऑफरसाठी जोडा" QR (ready pictures, sixth tool)
- **Page:** `/dashboard/ready/join` (Lite and Pro, no `proOnly()`), a tile in the "तयार चित्रं" hub. `READY_TOOLS` now
  has 6 tools, and `ready.homeHelp` names the join QR. `liteTabFor()` keeps it on the Lite Home tab.
- **What the QR holds:** `wa.me/<shop number>?text=<message>` (`joinLink()` → `whatsAppSendLink()`, `lib/ready/join.ts`).
  - The number is the shop's WhatsApp number, else its phone (`joinNumber()`, the same rule as the website's order
    button). With neither, there is no QR: the page asks for a number and links to `/profile/contact?back=join`
    (`PROFILE_RETURN_TARGETS` has `join`, so Next comes back here). The print page redirects to the QR page.
  - The message is `ready.join.message` in the shop's post language (`pictureLanguage()`): "नमस्कार {shop}, मला
    तुमच्या ऑफर WhatsApp वर पाठवा." The customer sends it from their own WhatsApp; that message is their yes.
- **Picture:** drawn in the owner's browser with the poster painter. The UPI card layout became the generic
  `layoutQrCard()` (`lib/ready/layouts.ts`; `layoutUpiCard()` now wraps it): shop name, "ऑफरसाठी स्कॅन करा", the QR,
  "WhatsApp: 98220 12345" (`displayNumber()`), a help line and the town. Shared or downloaded at the post and status
  sizes (`JoinMaker`, `components/ready/join-maker.tsx`).
- **A4 print:** `/dashboard/ready/join/print`. The UPI print sheet's code became the shared `A4Sheet`
  (`components/ready/ready-canvas.tsx`) and `UPI_PRINT_SIZE` became `QR_PRINT_SIZE` (both QRs use it).
- **The page also shows** the message the customer sends, and three steps: save the number, add them in "माझे
  ग्राहक" choosing "त्यांनी WhatsApp वर मेसेज केला", then send offers (STOP → "संदेश बंद करा"). The steps fill in the
  customer form's own words (`{question}`, `{answer}`, `{stop}`), so they can never drift apart.
- **"माझे ग्राहक"** has a new "आणखी ग्राहक जोडा" card linking to the QR.
- **Checked:** the Marathi and English pictures (share PNG and A4) were read back by a QR reader (jsQR), also when
  shrunk to 30%, and give exactly the link with the message. The Marathi message is percent-encoded, so its QR is
  denser (81 modules against 45 in English); it still reads at every size tried.

## 2. Customer birthdays
- **Data:** `whatsapp_contacts.birthday_month` and `birthday_day` (smallint, both empty or both set). Database checks:
  `whatsapp_contacts_birthday_pair`, `_birthday_month` (1–12) and `_birthday_day` (up to 29 in February, 30 in April,
  June, September and November, else 31). **No year is kept.** RLS, grants and the guard trigger are unchanged (the
  owner already reads and writes only their own rows).
- **Rules** (`lib/customers/birthdays.ts`, pure, India-time day keys): `isValidBirthday()` matches the database check;
  29 February is remembered on 28 February in other years (`isBirthdayOn()`, `nextBirthday()`); `birthdaysToday()`;
  `upcomingBirthdays()` for the next `BIRTHDAY_UPCOMING_DAYS` (7, `lib/config/customers.ts`), today not included.
- **Saving:** two optional pickers, day and month (`BirthdayFields`), in the one-by-one form and in a new "नाव किंवा
  वाढदिवस बदला" fold under each customer (`ContactEdit`; its form is made only when opened and closes after saving).
  - Zod: `contactInputSchema` and the new `contactUpdateSchema` (`lib/validation/publishing.ts`) check both-or-neither
    and a real date. `parseBirthday()` gives the numbers.
  - Adding: `addWhatsAppContact()` stores the birthday when given (picked contacts have none).
  - Changing: `updateContactAction` (`app/dashboard/accounts/actions.ts`) → the owner's business → Zod →
    `allowRequest('customer_edit')` (120 per 10 min) → `updateWhatsAppContact()` (`lib/services/publishing.ts`): only
    the name and birthday change, filtered by owner and id; the number and how they agreed never change. Clearing both
    pickers removes the birthday.
- **Who gets wishes:** only customers who still want messages. A customer who said no keeps the saved date but is
  never listed for wishes or on Home.
- **Home card** (`BirthdaysHomeCard`, Lite and Pro Home, before the ready-pictures card): shown only on the day (India
  time), with up to 3 names ("… आणि आणखी N"), linking to the birthdays page. `listBirthdayCustomers()` returns an empty
  list on any error, so Home never breaks (also before the migration).
- **Birthdays page** `/dashboard/customers/birthdays` (link from the list header and the "आज वाढदिवस" banner on "माझे
  ग्राहक"):
  - Today: one "शुभेच्छा पाठवा" `wa.me` link per customer with the wish (`birthdayWish()`): "{name}, वाढदिवसाच्या
    हार्दिक शुभेच्छा! … — {shop}" in the shop's post language. No STOP line, no offer, no price. A customer saved
    with only a number is wished without a name. "झालं" ticks stay on the owner's phone for that day only
    (`localStorage`).
  - One birthday picture for everyone (`layoutGreeting()` with the approved title and line, the shop name and the
    town), shared or downloaded. No customer name on it.
  - The next 7 days, soonest first ("उद्या" for tomorrow).
  - With no birthdays saved, a short help with a button back to "माझे ग्राहक".
- **Not done:** no automatic sending, no SMS or email reminder, no birth year, no age.

## Tests
- **Unit:** `tests/unit/competitor-stage-4.test.ts` (22).
  - Join QR: number choice, display, link and message in 3 languages, no number, layout inside the frame at 4 sizes,
    tool, file name and return target.
  - Birthdays: month lengths and 29 February, saved columns, the 28 February rule, days to the next birthday across
    the new year, today/upcoming lists, day-and-month formatting.
  - Validation: optional, both-or-neither, impossible dates, the edit schema never takes a number, rate limit.
  - Wish: name and shop, no STOP/offer/price, no number as a name; one picture without a name in 3 languages.
  - Words: all 58 in Marathi and Hindi with the same placeholders, no year, and the steps quote the form's words.
  - Stage 2's tool test now expects 6 tools; `i18n-keys.test.ts` adds `join`. Full run: 36 files, 609 tests.
- **pgTAP:** `supabase/tests/database/competitor_stage_4.test.sql` (18): the columns (no year column, smallint), RLS
  on, the owner saves 15 August and 29 February, 30 February / 31 April / month 13 / day 0 / one part missing are
  refused (23514), clearing works, another owner can neither see nor change it, anonymous is refused (42501).
  - Dry run on production inside one transaction that was rolled back: 18/18. Afterwards no column, test user or shop
    was left (checked with SQL).
- **E2E:** `tests/e2e/competitor-stage-4.spec.ts` (5). The three birthday tests skip until the migration is applied,
  because local e2e uses the production database.
  - Pro: stage 3 + stage 4 → 9 passed, 3 skipped. Lite: stages 2, 3 and 4 → 16 passed, 3 skipped. Stage 2 (Pro): 7/7.
  - Stage 3's test needed no change for the new edit fold: the form is made only when opened.
- **Phone check** at 360 px in Marathi, Hindi and English (Lite) and Marathi and English (Pro): no sideways
  scrolling, no small targets. axe's only note is `target-size` on the "वाढदिवस" link in one scroll position where the
  sticky top bar covers it; the link is 44 px tall. Every screenshot was looked at.
- **Clean-up:** no e2e shops, contacts, websites or setup rows left (checked with SQL). No real shop was touched.

## After the owner's yes (2026-12-12, "ho")
- **Migration** applied to production as `20261212162529_competitor_stage_4` (the local file was renamed to that
  version). The real columns match `types/database.ts` (`birthday_day`, `birthday_month`: smallint, nullable) and the
  three checks exist (`whatsapp_contacts_birthday_pair`, `_birthday_month`, `_birthday_day`).
- **Advisors:** nothing new for this change (security: the same known notes on secret-gated functions and tables
  without policies; performance: unused-index notes only).
- **pgTAP on production** (one transaction, rolled back): 18/18. No test user, shop or birthday left (checked with SQL).
- **E2E with the birthday columns** (the three birthday tests now run):
  - Pro: stage 4 → 5/5; stage 3 → 7/7.
  - Lite: stages 3 + 4 → 12/12.
  - Two fixes, both in the test only: the add form stays open after a save (ready for the next customer), so the test
    no longer taps its title again and instead checks that the form came back empty, birthday included; the test's
    "said no" customer now also sets `opted_out_by`, as the database requires.
- **Phone check with birthday data** at 360 px (Lite Marathi; Pro Hindi and English): the Home card on the day, the
  birthdays page (wishes, one picture, the next 7 days), the edit fold and the add form. No sideways scrolling, no
  small targets; the same single axe note as before (sticky bar over a 44 px link in one scroll position). Every
  screenshot was looked at.
- **Clean-up:** no e2e shops, contacts, websites, referrals or birthdays left (checked with SQL). No real shop touched.

## Deployed (2026-12-12)
- Release `7ec8f6c` is live on dukaansathi.co.in (Vercel production deployment READY).
- On production with Lite on (`E2E_LITE=1`, no paid-provider suites): stages 3 + 4 → 12/12 (the three birthday tests
  included); stages 1 + 2 → 9 passed, 1 expected skip.
- No runtime errors after the deploy. No e2e shops, contacts, setup rows, offerings, referrals or birthdays left
  (checked with SQL). No real shop touched.
