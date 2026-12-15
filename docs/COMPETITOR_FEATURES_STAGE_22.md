# Competitor features stage 22 — customer list as a CSV file

**Status: deployed to production 2026-12-15 (release `2f30452`)** (owner's choice "ग्राहक यादी CSV (शिफारस)" after
stage 21). Decisions were made on the owner's standing "dont ask me do on your own" and are listed below; the owner can
ask for any of them to change.

## What changed

Shop owners often keep their customers in a notebook, in Excel or in Google Sheets, and want a copy of "माझे ग्राहक"
they can keep. Now, from "माझे ग्राहक" → "Excel / CSV फाइल" (`/dashboard/customers/file`, Lite and Pro, every plan):

1. **"यादी डाउनलोड करा (CSV)"** downloads every customer of the shop as one CSV file
   (`customers-<India date>.csv`): name, mobile number, group, birthday day, birthday month, "मेसेज हवेत?" (हो/नाही),
   how they agreed and the day they were added — column names and values in the owner's language. A note says the file
   has customers' mobile numbers and should be kept safe.
2. **"फाइलमधून ग्राहक जोडा"**: three steps say how to save a list from Excel or Google Sheets as CSV; "रिकामी नमुना
   फाइल डाउनलोड करा" gives a file with only the column names. The owner picks a CSV file; it is read **only on the
   phone** and shows:
   - what was left out and why ("फाइलबद्दल"): rows without a proper mobile number (with their row numbers), numbers
     repeated in the file, customers already in the list (never changed), customers marked "नाही", group names that are
     too long (added without a group), birthdays that could not be read (added without one), customers past the
     500-customer limit;
   - "जोडण्यासाठी तयार: 4 ग्राहक" with each customer's name, number, group and birthday, and a ✕ to take anyone out;
   - "त्यांनी संमती कशी दिली?" (the same choices as adding one customer), the consent tick, and "4 ग्राहक जोडा".
3. A file with too many new groups is refused before anything is saved ("या फाइलमध्ये 2 नवीन गट आहेत. एका दुकानात
   जास्तीत जास्त 20 गट…"). A real Excel file (.xlsx) gets "ही Excel फाइल आहे… “CSV” म्हणून जतन करा".

## Rules

- **Only customers who agreed**: the page says so; nothing is saved without "त्यांनी संमती कशी दिली?" and the consent
  tick (Zod `contactImportSchema`, `consent: z.literal(true)`, `optInSource` one of `OPT_IN_SOURCES` — the same list
  and database check as adding one customer; no migration).
- **Customers already in the list never change** (name, group, birthday, how they agreed and "said no" all stay):
  `importWhatsAppContacts()` adds only numbers new to the shop (`upsert … ignoreDuplicates`), and the phone leaves them
  out first. Customers marked "नाही"/"No"/"नहीं" in the file are never added as agreeing.
- **The list limit stays 500** (`CUSTOMER_LIST_MAX`): the phone takes only as many as there is room for, and the server
  refuses a batch that would go past it ("customers.file.full").
- **Groups follow stage 21**: a name the shop has (letter case aside) joins that group; new groups count against the
  20-group limit, checked on the phone, on the server (`resolveCustomerGroups()`) and by the database triggers.
  Birthdays follow stage 4 (day and month only, real dates).
- **Saved only through the server**, at most `CUSTOMER_BATCH_MAX` (50) customers per request (`importContactsAction`,
  rate limit `customers_import` 40 per 10 minutes — enough for 500 customers), owner from the session, never from the
  browser. If one batch fails, what was saved stays saved and the rest stays on the screen to try again.
- **The download is made on request and never kept**: `GET /dashboard/customers/file/download` for the signed-in owner
  only (RLS and `owner_id` filter), `Cache-Control: no-store`, rate limit `customers_export` 20 per 10 minutes. Cells
  that could run as spreadsheet formulas are guarded (`csvCell()`), Indian numbers are written as "98765 43210" so
  Excel keeps them as text, and the file is UTF-8 with a BOM so Excel shows Marathi and Hindi correctly.
- **Nothing about the customers is logged**; the picked file is never uploaded or stored; no AI, no credits, no
  WhatsApp API; the Synqora study still never receives customers.

## Reading a file

`readCustomerFile()` (`lib/customers/customer-file.ts`, pure, unit-tested) reads CSV from Excel ("CSV UTF-8", also
semicolon files from Excel set to other countries), Google Sheets, Google Contacts exports and the download itself:

- quoted cells (commas, quotes and line breaks inside), a BOM, comma/semicolon/tab separators;
- column names in English, Marathi or Hindi (the download's own names, and common ones such as "Mobile No", "Mob",
  "Phone 1 - Value", "ग्राहकाचे नाव"); with several number-like columns, the one with the most real numbers;
- no column names at all: the number column is the one with the most real numbers, the name the first column with
  words (so "नाव, नंबर" and "क्र., नाव, नंबर" both work);
- Indian mobiles in any usual form (`98765 43210`, `098765…`, `+91…`, `'+91…`), and other countries' numbers with `+`
  (`normalizePhone()`, as everywhere else);
- a missing name becomes the number (as when picking from the phone); names are cut to 80 letters.

## Decisions (owner's standing go-ahead)

- **CSV, not .xlsx** — every phone, Excel and Google Sheets opens and saves CSV; reading .xlsx would need a large
  library in the browser. A real Excel file gets a clear message to save it as CSV.
- **Read on the phone, saved in batches through the server** — the owner sees exactly who will be added before
  anything is saved; the server checks everything again.
- **Never update existing customers from a file** — a file cannot undo a customer's "no", and nothing the owner
  changed in the app is overwritten by an old spreadsheet.
- **"How they agreed" is chosen once for the whole file**, like picking from the phone; it is never read from the file.
- **The download includes customers who said no** (marked "नाही"), so the owner's copy is complete; adding the file
  back leaves them out.
- **No new database objects** — the import reuses `whatsapp_contacts`, its checks and the stage 21 group triggers.

## Code

- `lib/customers/customer-file.ts` (pure): `FILE_COLUMNS`, `HEADER_NAMES`, `headerColumn()`, `filePhone()`,
  `customerFileRows()`, `csvDelimiter()`, `parseCsv()`, `readCustomerFile()`, `looksLikeSpreadsheetFile()`.
- `lib/config/customers.ts`: `CUSTOMERS_FILE_PATH`, `CUSTOMERS_FILE_DOWNLOAD_PATH`, `CUSTOMER_FILE_MAX_KB` (200);
  `lib/config/rate-limits.ts`: `customers_import`, `customers_export`.
- `lib/validation/publishing.ts`: `contactImportSchema`.
- `lib/services/customer-groups.ts`: `resolveCustomerGroups()` (many customers at once);
  `lib/services/publishing.ts`: `importWhatsAppContacts()`; `app/dashboard/accounts/actions.ts`:
  `importContactsAction`.
- `app/dashboard/customers/file/page.tsx`, `app/dashboard/customers/file/download/route.ts`,
  `components/customers/customer-file-import.tsx`; the card on `app/dashboard/customers/page.tsx`.
- Words: 48 new `customers.file.*` keys in English, Marathi and Hindi —
  [COMPETITOR_FEATURES_STAGE_22_MARATHI.md](COMPETITOR_FEATURES_STAGE_22_MARATHI.md).

## Tests

- Unit `tests/unit/competitor-stage-22.test.ts` (37): CSV reading (separators, quotes, BOM, blank rows), column names
  in three languages (kept in step with the `customers.file.col.*` words), files without column names, Google Contacts
  exports, row numbers, repeated / already-listed / "no" customers, groups, birthdays, the room left, Excel files, the
  download rows and formula guard, reading the download back, the schema (consent, source, batch size, nothing about
  the owner from the browser), owner-only writes, rate limits, no AI/credits/upload, words with matching placeholders.
- e2e `tests/e2e/competitor-stage-22.spec.ts` (6, Pro and Lite): the card and the empty sample; the download's
  content; adding from a file (notes, preview, ✕, source, consent, database rows, existing customers unchanged, the
  same file again, the download read back); the 20-group limit; the 500-customer limit; another owner and signed-out
  visitors get nothing.

## Checks (2026-12-15)

lint, typecheck, unit 880/880 (53 files; new 37), build pass. e2e on a local server with mocks: stage 22 Pro 6/6,
Lite 6/6 (again after the last change); regression stage 21 + 3 + 4 Pro 18/18, stage 21 Lite 6/6. Phone check 360 px
in Marathi, Hindi and English: no sideways scrolling; the preview list, notes and buttons fit.

## On production (2026-12-15, release `2f30452`, Lite on)

Health shows the release; `/dashboard/customers/file` and its download send signed-out visitors to sign in (307).
e2e on production with the two test owners only: stage 22 6/6 (download, adding from a file, the 20-group and
500-customer limits, another owner) and stage 21 6/6. No runtime errors in the hour after the release. No test data
left (checked with SQL: no test shops, customers, offerings or subscriptions; no customer of any shop in a group);
no real shop touched; no migration, so no database tests or advisors to run again.
