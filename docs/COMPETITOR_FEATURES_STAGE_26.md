# Competitor features stage 26 — "WhatsApp Business" step in the setup journey

**Status: deployed to production 2026-12-15 (release `61b188f`).** From the owner's report "DukaanSathi + Synqora: अंतिम अहवाल"
(P1 plan, feature 1 "FB, Instagram, WhatsApp Business, Google profile setup wizard": the wizard had no WhatsApp
Business step), the owner's choice "अहवालातलं पुढचं P1 काम (शिफारस)" after stage 25. Built on the owner's standing
"dont ask me do on your own"; the decisions below can be changed on the owner's word.

## What changed

"माझा डिजिटल सेटअप" has a sixth step, **"WhatsApp Business"** (`/dashboard/setup/whatsapp`, Lite and Pro, both
paths), listed last:

1. **What it is and why**, in one line each ("WhatsApp Business हे दुकानांसाठी बनवलेलं मोफत WhatsApp ॲप आहे." /
   "ग्राहकांना दुकानाचं नाव, वेळ आणि पत्ता दिसतो, आणि तुम्ही कामात असतानाही त्यांना उत्तर जातं.").
2. **"तुमची माहिती — कॉपी करा"**: the shop's name, category, address, opening hours and description from the saved
   profile, each with "कॉपी" (the same copy fields as the Google and Facebook steps; missing ones are named with a link
   to fill them in).
3. **"WhatsApp Business साठी तयार मेसेज"**: a greeting message and an away message to paste in WhatsApp Business'
   own "Greeting message" / "Away message", in the shop's post language, with only the shop's name in them (no offer,
   price or promise).
4. **"दुकानाचा WhatsApp नंबर"**: one button to the profile's contact question (`/profile/contact?back=whatsapp`),
   which comes straight back to the step after "पुढे". When a number is saved the button says "नंबर बदला".
5. **The written guide** (8 lines, "कसं करायचं — पायरी पायरीने", "तपासलं: १५ डिसें, २०२६"), with the usual
   "मला समजलं नाही, विचारा" (AI answer from this guide) and "नंतर करतो".

## Decisions taken (owner can change any of them)

- **Optional, never required.** On both paths. "Setup complete", the "x / y पायऱ्या पूर्ण" count, the next step on
  top, "सगळं तयार!", the finish mark and the free Starter month are exactly as before. Reason: the report asked for
  the step, not for a new condition on the free month, and changing what "complete" means would change a paid
  promise (Stage E).
- **Done = the shop's WhatsApp number is saved** (`businesses.whatsapp_number`, at least 10 digits). That is the only
  proof DukaanSathi can see: there is no WhatsApp Business API here, and the app never checks or claims that the
  WhatsApp Business app itself is set up. "नंतर करतो" never counts as Done; a saved number wins over "नंतर".
- **Not on the finish card.** "सगळं तयार!" lists only what is really live (website, Google, connected pages, review
  QR); a saved number is not proof that WhatsApp Business is live.
- **The guide was checked against WhatsApp's own help pages** (faq.whatsapp.com, 2026-12-15): install from Play
  Store; back up chats first when moving a number from WhatsApp; "Agree and continue", choose the number, "Continue"
  and "Allow" to bring chats along; one number works in one app at a time; a 6-digit SMS code; the business profile,
  "Greeting message" and "Away message" under the **"Tools"** tab (older app: ⋮ → "Business tools"). The 6-digit code
  is to be typed only into WhatsApp and told to nobody, "आम्हालाही नाही" — like every guide, it never asks for a
  password or a code (unit test, all three languages).
- **Ready messages** use only the shop's name; nothing invented (unit test: no ₹, %, offer, discount, free).

## Code

- `lib/config/setup.ts`: `SETUP_STEPS` gains `WHATSAPP` (last); `REQUIRED_STEPS.AUTOMATIC` is now an explicit list
  without it; slug `whatsapp`; `SETUP_GUIDE_CHECKED_ON` per step (`guideCheckedOn()`), WHATSAPP 2026-12-15.
- `lib/setup/status.ts`: `hasWhatsAppNumber()`; `SetupFacts.whatsappNumber`; the WHATSAPP case (DONE / LATER /
  NOT_STARTED "optional"); never required, also before a path is chosen.
- `lib/data/setup.ts`: passes the saved number. `lib/profile/journey.ts`: return target `whatsapp`.
- `lib/setup/guides.ts`: icon and the 8 guide line icons. `components/setup/step-guide.tsx`: per-step checked date.
- `app/dashboard/setup/[step]/page.tsx`: `WhatsAppStep` (copy fields, ready messages, number button).
- Words: 24 new keys in en/mr/hi (`setup.step.WHATSAPP.*`, `setup.guide.WHATSAPP.*`, `setup.whatsapp.*`).

## Database

Migration `20261215192134_setup_whatsapp_step.sql` (applied to production 2026-12-15) widens only the step lists:
`business_setup_later_steps_check` (so "नंतर करतो" can be saved), `setup_questions_step_check` and the list inside
`setup_question_begin()` (so "मला समजलं नाही, विचारा" works for this step; same body otherwise, same grants). No new
table, column or grant. Generated types do not change (checks and function bodies are not in them). The config-sync
unit test now reads the latest definition of all three lists.

## Checks (2026-12-15)

- lint, typecheck, unit 927/927 (new: `competitor-stage-26` 9 tests; config-sync reads the latest lists), build.
- pgTAP: `setup_journey.test.sql` now plans 52 (WhatsApp can be put off; a WhatsApp question is counted). The
  stage 26 part ran on production inside a rolled-back transaction: 12/12 (the full file timed out at the gateway
  once; nothing was kept, checked with SQL).
- Security advisors: the same known list as before (secret-gated or owner-checked functions), nothing new.
- e2e on a local server: Pro (Lite off) stage 26 3/3, setup-journey 2/2, stage 24 5/5; Lite (Lite on, Meta pending)
  stage 26 3/3 — including the tap through the contact question and back — and setup-meta-pending 1/1.
- Phone 360 px, Marathi: setup list, step page and Done state; no sideways scrolling.
- Production after deploy (Lite on): health `61b188f`; `/dashboard/setup/whatsapp` sends visitors to sign in; e2e
  stage 26 3/3; no runtime errors in the last hour; SQL: no test shop, setup row, customer or offering left, test
  profiles back to English.
