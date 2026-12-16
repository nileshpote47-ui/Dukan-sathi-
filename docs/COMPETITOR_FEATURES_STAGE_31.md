# Competitor features stage 31 — crops in the customer file ("पिकं CSV फाइलमध्ये")

**Status: deployed to production 2026-12-16 (release `abcfb1b`; production e2e stages 31 + 22 9/9, test data cleaned up, no runtime errors).** The owner's choice of all four next
items ("a b c d", 2026-12-16), item b: the customer file of stage 22 carries the farmers' crops of stage 29. Built
on the owner's standing "dont ask me do on your own"; the decisions below can be changed on the owner's word.

## What changed

- **Download** ("यादी डाउनलोड करा (CSV)"): farm shops (category in the farm group, `isFarmShop()`) and any shop that
  noted a crop get one more column, **"पिकं"** (Hindi "फसलें", English "Crops"), right after "शेवटची भेट". Each cell
  lists the customer's crops with their sowing or planting day, oldest first, in the owner's language:
  `कापूस 2026-06-15; सोयाबीन 2026-07-01`. The empty sample file gets the same column. Other shops' files are exactly
  as before.
- **Adding customers from a file**: the "पिकं" column (or "पीक", "Crop", "फसल" …) is read for customers **new to the
  list** only. Each crop is a name and a day — `कापूस 2026-06-15`, `गहू 15-11-2026`, `Cotton 15/6/2026` — separated by
  `;`, `,`, `|` or a new line. The preview shows the crops under each customer ("कापूस · १५ जून, २०२६"); crops that
  cannot be read are counted in one note and left out (the customer is still added). After saving, the message says
  how many crops were noted ("2 नवीन ग्राहक जोडले. 2 पिकं नोंदवली."), and the farmers appear on "शेतकरी आणि पिकं"
  with their reminders.
- The page shows one help line for farm shops: "पिकं: पिकाचं नाव आणि लागवडीची तारीख लिहा, उदा. …".

## Decisions taken (owner can change any of them)

- **Crop names are never guessed.** A crop is read only by the app's own crop words in Marathi, Hindi and English
  (`crops.kind.*`, sent from the server because the phone loads only the owner's language), the crop keys, and a short
  list of common other names (`CROP_FILE_ALIASES`: soyabean, toor/तुअर/अरहर, chana, paddy, कपाशी, संत्री, मोसंबी …).
  Anything else ("सफरचंद", a spelling mistake) is counted as "समजली नाहीत".
- **Days**: from 2020-01-01 until today (as on the crops page; a future sowing is refused), written year first or day
  first. At most **5 crops per customer** (stage 29's limit); the same crop on the same day is kept once.
- **Only new customers bring crops.** A customer already in the list never changes from a file (stage 22's rule), so
  their crops are not added either; the owner notes those on "शेतकरी आणि पिकं".
- **If saving the crops fails** after the customers were saved, the customers stay and the owner is told to note the
  crops on "शेतकरी आणि पिकं" (no half-saved crops: one insert for the batch).
- The download's column appears for farm shops even before any crop is noted, so the sample file shows where crops go.

## What it does not do

No migration: crops are saved in the existing `customer_crops` (stage 29), only for the owner's own customers just
added (composite key and RLS check it again). The file is still read only on the phone and never uploaded or stored;
the download is still made on request and never kept. No AI, no credits, nothing sent to customers or Synqora.

## Files

- `lib/config/crops.ts` — `CROP_FILE_ALIASES`.
- `lib/customers/customer-file.ts` — `CROP_COLUMN`, `fileColumns()`, `cropCell()`, `tidyCropName()`,
  `dayKeyFromFile()`, `cropNameLookup()`, `cropsFromFile()`; `customerFileRows(…, withCrops)`; `readCustomerFile()`
  reads crops with `cropNames`; `FileNotes.badCrop`.
- `lib/customers/crop-names.ts` — `cropNamesForFile()` (server only).
- `lib/validation/crops.ts` — `fileCropsSchema`; `lib/validation/publishing.ts` — `crops` on `contactImportSchema`.
- `lib/services/publishing.ts` — `importWhatsAppContacts()` notes the crops of the customers just added.
- `app/dashboard/accounts/actions.ts` — `importContactsAction()` returns `crops` / `cropsFailed`.
- `app/dashboard/customers/file/download/route.ts`, `app/dashboard/customers/file/page.tsx`,
  `components/customers/customer-file-import.tsx`.
- Words (en, mr, hi): [COMPETITOR_FEATURES_STAGE_31_MARATHI.md](COMPETITOR_FEATURES_STAGE_31_MARATHI.md).

## Checks (2026-12-16)

- lint, typecheck, build pass; unit 996/996; `tests/unit/competitor-stage-31.test.ts` 17/17 (column place and names,
  the cell, every crop word of every language for one crop only, the other names, unknown names never guessed, days,
  the 5-crop limit, repeats, reading the download back in en/mr/hi, only new customers, no crops without the server's
  words, the server checks, the service and route wiring, nothing to Synqora); stage 22's route check now allows the
  second error-code log line.
- e2e local Pro: `competitor-stage-31` 3/3, `competitor-stage-22` 6/6, stages 28, 29, 30 12/12.
- e2e local Lite: stages 31, 22, 29 14/14.
- Phone 360 px in Marathi: the file page with the crops help line, and the preview with "कापूस · १५ जून, २०२६",
  "गहू · १५ नोव्हें, २०२६" and the note for the crop it could not read.
