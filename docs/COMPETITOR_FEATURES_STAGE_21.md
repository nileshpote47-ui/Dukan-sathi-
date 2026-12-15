# Competitor features stage 21 — customer groups

**Status: deployed to production 2026-12-15 (release `0615a4a`)** (owner's choice "ग्राहकांचे गट (शिफारस)" after stage 20). Decisions were made
on the owner's standing "dont ask me do on your own" and are listed below; the owner can ask for any of them to change.

## What changed

"माझे ग्राहक" (stage 3) is one long list. A shop that sells to farmers, to wholesale buyers and to everyday customers
wants to send a seed offer only to farmers. Now:

1. **Each customer can be in one group** ("गट"), in the owner's own words. When adding a customer ("एक ग्राहक जोडा"),
   picking customers from the phone (one group for the new ones picked that time) or changing one ("नाव, गट किंवा
   वाढदिवस बदला"), the owner taps a group the shop already has, a ready one ("नेहमीचे ग्राहक", "घाऊक", "शेतकरी") or
   "गट नाही", or types a new name ("किंवा नवा गट लिहा"). The help line says the group is seen only by the owner and is
   not a WhatsApp group.
2. **Chips above the list**: "सगळे (4)", one per group with its count, and "गट नाही (1)" (shown only once the shop has a
   group). A chip shows only that group (`?group=<name>`, `?ungrouped=1`). Each customer shows a "गट: शेतकरी" badge.
3. **While one group is shown**: "शेतकरी गटाला ऑफर पाठवा (2)" (customers who still want messages) opens "ग्राहकांना
   ऑफर पाठवा" already on that group, and the fold "“शेतकरी” गट बदला किंवा काढा" gives the group a new name (a name the
   shop already has joins the two groups) or removes it after "हो, गट काढा" (its customers stay in the list without a
   group).
4. **The three send lists** — the offer (stage 3), the festival offer (stage 5) and the WhatsApp item list (stage 20) —
   show "कोणाला पाठवायचं?" chips when customers have groups: everyone, one group or those without a group. The "2 पैकी
   1 झाले" count follows the chosen group; the "पाठवलं" ticks stay with the message.

## Rules

- **One group per customer**, stored only in `whatsapp_contacts.customer_group` (owners read and change only their own
  customers: the table's RLS). Null = no group.
- **The owner's own words**: 1–30 letters after spaces are tidied (`cleanGroupName()`: single spaces, none at either
  end). The database refuses anything else (check `whatsapp_contacts_customer_group`), and the Zod schemas count the
  letters after tidying (`CUSTOMER_GROUP_MAX` = the check).
- **Same group, letter case aside**: a typed "WHOLESALE" joins the shop's "Wholesale" (`matchGroup()` on the server,
  `resolveCustomerGroup()`), so one group does not split into two by a capital letter.
- **At most 20 groups per shop** (`CUSTOMER_GROUPS_MAX` = function `whatsapp_contacts_group_limit()`, run by the
  triggers `whatsapp_contacts_group_limit_insert` / `_update` once per statement, after it), so the chips stay
  readable on a phone. The server checks first and says "या दुकानाचे जितके गट होऊ शकतात तितके झाले…"; the database
  refuses it again (a refused write reads as the same message, `groupWriteError()`). The check is per statement, not
  per row, so renaming a group of several customers works for a shop that already has 20 groups (found in the
  self-review before release: a row-by-row check counted the half-renamed group twice).
- **Saved only through the server**: adding (`addContactAction`, `addContactsAction`) and changing
  (`updateContactAction`) a customer take an optional `group`; picking from the phone sets the group only on customers
  new to the list (customers already in it keep theirs). Renaming and removing are `renameGroupAction` /
  `removeGroupAction` (Zod `groupRenameSchema` / `groupRemoveSchema`, rate limit `customer_group` 30 per 10 minutes),
  limited to the owner's own customers.
- **The group name is never sent to customers** and never in a message; sending stays one customer at a time from the
  owner's own WhatsApp (`wa.me`), with the stop line, and only to customers who still want messages.
- **Nothing else changes**: no AI, no credits, no WhatsApp API, nothing new kept on the phone, and the Synqora study
  still never receives customers (unit test).

## Decisions (owner's standing go-ahead)

- **One group per customer, not tags** — simpler to choose on a phone and to understand ("हा ग्राहक कोणत्या गटात?").
  A customer in two kinds of business can be put in the group that matters most for offers.
- **A column, not a groups table** — a group exists while some customer is in it; renaming or removing changes the
  customers' rows. No empty groups to manage.
- **Three ready groups** ("नेहमीचे ग्राहक", "घाऊक", "शेतकरी") because they fit most of the shops using the app (agro,
  kirana, wholesale); any other name can be typed.
- **"गट" / "समूह", not "ग्रुप"**, so owners do not think the app makes WhatsApp groups.
- **Opted-out customers keep their group** (so the count on the customers page includes them), but they never get a
  send button and the offer link counts only customers who still want messages.

## Code

- Database: `supabase/migrations/20261215070523_customer_groups.sql` (column, check, partial index) and
  `supabase/migrations/20261215073507_customer_groups_statement_check.sql` (the 20-group check as two AFTER … FOR EACH
  STATEMENT triggers with a transition table, `search_path = ''`, no execute for `anon`/`authenticated`; replaces the
  first migration's row-by-row trigger); pgTAP `supabase/tests/database/customer_groups.test.sql` (21 tests);
  `types/database.ts`.
- `lib/customers/groups.ts` (pure): `cleanGroupName()`, `isGroupNameValid()`, `sameGroup()`, `matchGroup()`,
  `groupCounts()`, `inGroup()`, `groupFilterFrom()`, `groupQuery()`, `sameFilter()`.
- `lib/config/customers.ts`: `CUSTOMER_GROUP_MAX`, `CUSTOMER_GROUPS_MAX`, `CUSTOMER_GROUP_SUGGESTIONS`.
- `lib/validation/publishing.ts`: `group` on the three customer schemas; `groupRenameSchema`, `groupRemoveSchema`.
- `lib/services/customer-groups.ts` (server-only): `resolveCustomerGroup()`, `groupWriteError()`,
  `renameCustomerGroup()`, `removeCustomerGroup()`; `lib/services/publishing.ts` saves the group with a customer.
- `app/dashboard/accounts/actions.ts`: `renameGroupAction`, `removeGroupAction`; `lib/config/rate-limits.ts`:
  `customer_group`.
- UI: `components/customers/group-field.tsx` (`GroupField`, `CustomerGroupsProvider` — the shop's group names given
  once per page, not to each of up to 500 change forms), `components/customers/group-manage.tsx`,
  `components/customers/send-list.tsx` (chips), and the customers, send, festival offer and item list pages.

## Words

27 new, 1 changed — [COMPETITOR_FEATURES_STAGE_21_MARATHI.md](COMPETITOR_FEATURES_STAGE_21_MARATHI.md).

## Checks (2026-12-15)

- Migrations applied to production (versions `20261215070523` and `20261215073507`); pgTAP 21/21 on the production
  database (rolled back): the column, the two statement triggers (the old row trigger gone), no execute for signed-in
  users, RLS on, a Marathi group, untidy and too-long names refused, 20 groups allowed and a 21st refused (by an update
  and by a two-row insert), an existing group still usable, a group of two customers renamed at 20 groups, another
  owner sees and changes nothing.
  Security advisors: nothing new (only the known kinds).
- lint, typecheck, unit 843/843 (new `tests/unit/competitor-stage-21.test.ts`, 18 tests: tidying, letter case,
  counts, filters and links, the limits matching the migration, the schemas, the rate limit, no AI/credits, the group
  never in a customer message, nothing to Synqora, owner-only writes, every word in three languages with the same
  placeholders and the "not a WhatsApp group" line), build pass.
- e2e `tests/e2e/competitor-stage-21.spec.ts` (6 tests: choose or type a group, tidy spaces, join by letter case,
  badges and chip counts; one group at a time on the list, the offer link and the send list with its chips, the group
  name not in the message; the item list's chips; rename joining another group and remove keeping the customers; the
  20-group limit message and, at 20 groups, renaming a group of two customers; another owner sees and changes nothing)
  on a local server: **Pro 6/6** (again after the statement-level fix), **Lite 6/6**. Stages
  3, 4, 5 and 20 again: Pro 17 passed (+2 skipped by date), Lite stage 4 + 20 9/9 and stage 3 + 5 8 passed (+2
  skipped). The stage 4 test now uses the changed words "Change name, group or birthday".
- Phone check 360 px in Marathi, Hindi and English: the chips, the badges, the group choice, the rename/remove fold and
  the send list's chips fit, no sideways scrolling.

## On production (2026-12-15, release `0615a4a`)

- Health shows the release; `/dashboard/customers` sends visitors to sign in (307 to the login page).
- e2e on dukaansathi.co.in with Lite on: stage 21 6/6 (including the rename at 20 groups), stage 20 4/4, stages 3 + 4
  12/12 (the stage 3 website test was slow once and passed on its own rerun and in a full rerun of stage 3, 7/7).
- Vercel runtime errors in the last hour: none. Test data: none left (businesses, customers, offerings and
  subscriptions of the test owners all 0; no customer has a group); no real shop touched.
