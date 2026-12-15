# Synqora study API — the contract between DukaanSathi and Synqora

This is the contract for "Synqora अभ्यास" (competitor features stage 19). The plan behind it is option A in
`docs/SYNQORA_INTEGRATION_PLAN.md`. DukaanSathi's side is built and deployed. Synqora's side (the two endpoints
below and the callback) is built in the Synqora repository (`src/api/`, branch `claude/dukaansathi-study-api`,
2026-12-15; see "Synqora's side" at the end) and is not deployed yet. Until Synqora is live and both secrets are set,
DukaanSathi's page shows "लवकरच" and never calls Synqora.

## Settings

| Where | Name | Value |
|---|---|---|
| DukaanSathi (Vercel, server-only) | `SYNQORA_URL` | Synqora's https address, with no path (for example `https://synqora.example.in`) |
| DukaanSathi (Vercel, server-only) | `SYNQORA_SHARED_SECRET` | a random secret of at least 32 characters |
| Synqora | `SYNQORA_SHARED_SECRET` | the same value as DukaanSathi's `SYNQORA_SHARED_SECRET` |
| Synqora | `SYNQORA_DUKAANSATHI_CALLBACK_URL` | `https://dukaansathi.co.in/api/synqora/callback` |

## Signing (both directions)

Every request and every callback carries two headers:

```
X-Synqora-Timestamp: <unix time in seconds>
X-Synqora-Signature: v1=<lowercase hex of HMAC-SHA256(shared secret, "<timestamp>.<raw body>")>
```

The receiver recomputes the signature over the **raw body bytes exactly as received**. It refuses a missing or wrong
signature, and a timestamp more than 300 seconds away from its own clock. Compare with a constant-time comparison.
DukaanSathi's code: `lib/synqora/signature.ts`.

## 1. DukaanSathi → Synqora: `POST {SYNQORA_URL}/api/study`

DukaanSathi sends this after the owner ticks the consent box and taps "अभ्यास सुरू करा". It is signed as above,
with `Content-Type: application/json`.

```json
{
  "requestId": "6f1c2c1e-1d55-4b2a-9d55-0d6f5a4f1b3e",
  "callbackUrl": "https://dukaansathi.co.in/api/synqora/callback",
  "intake": {
    "businessName": "Shree Ganesh Kirana",
    "description": "Daily groceries, grains and oil since 2010",
    "pincode": "413512",
    "city": "Latur",
    "area": "Ausa, Ausa",
    "salesMode": "offline",
    "products": ["Rice", "Toor dal"],
    "customers": "Families in the village",
    "language": "mr"
  }
}
```

- `intake` uses the field names of Synqora's `BusinessIntake`. Fields that are not sent (`ownerName`,
  `yearsInBusiness`, `staffCount`, `monthlyRevenueRange`, `goals`, `challenges`, `onlinePresence`,
  `aiBudgetInrPerMonth`, `geo`) take Synqora's own defaults.
- DukaanSathi **never** sends the phone number, email, WhatsApp number, UPI ID, customers, birthdays, the owner's
  name, the map location or login details.
- **Answer:** `202` (or any 2xx) means Synqora accepted the request and will call back. Any other answer, no answer
  within 10 seconds, or a redirect means "not accepted". DukaanSathi then gives the request back (it is not counted)
  and does not retry. The owner can tap again.
- Synqora must keep `requestId` and use it in the callback. It must not trust `callbackUrl` blindly: call back only
  to the configured DukaanSathi address.

## 2. Synqora → DukaanSathi: `POST https://dukaansathi.co.in/api/synqora/callback`

Synqora sends this when the study is ready, or when it could not be made. It is signed as above, and the body must
be at most 200 000 bytes.

```json
{ "requestId": "6f1c2c1e-…", "status": "ready", "study": { …MarketStudy… } }
{ "requestId": "6f1c2c1e-…", "status": "failed" }
```

`study` has the shape of Synqora's `MarketStudy` (`basis`, `localAreaOverview`, `competitors[]`, `demandSignals[]`,
`searchInterest[]`, `onlineDemand`, `seasonality[]`, `customerNeeds[]`, `gaps[]`, `opportunities[]`, `risks[]`,
`sources[]`), written in the `intake.language`. DukaanSathi keeps at most 15 competitors, 20 sources and 12 items in
every other list. It cuts long text, drops unknown fields and shows sources as links only when they are plain https
addresses. A source that is not an address is shown as text, so write it in the `intake.language` too (for example
"Synqora चा अनुभव" rather than "Synqora playbook"), or leave it empty.

| Answer | Meaning |
|---|---|
| `204` | Saved. |
| `400` | The body is not valid JSON, or `requestId`/`status` is wrong. |
| `401` | The signature is missing, wrong or too old. |
| `404` | Unknown `requestId`, or the study is switched off in DukaanSathi. |
| `409` | That request was already answered, or was given up after 2 hours. |
| `413` | The body is too large. |
| `422` | The study did not match `MarketStudy`. The request is marked failed (not counted) and the owner may ask again. |

Synqora should not retry on `4xx`. It may retry a `5xx` or a network failure a few times within the 2 hours.

## 3. DukaanSathi → Synqora: `POST {SYNQORA_URL}/api/forget`

DukaanSathi sends this when the owner removes a study. It is signed as above. The body is
`{ "requestId": "6f1c2c1e-…" }`.

Synqora removes everything it kept for that request (the intake, the study and any research notes) and answers
`2xx`. DukaanSathi has already removed its own copy and does not retry. Synqora should also remove request data on
its own schedule (for example after 30 days).

## Limits on DukaanSathi's side

- One study per shop per India-time calendar month.
- One study at a time per shop.
- A request that was not accepted, failed, or got no answer within 2 hours is not counted.
- A study the owner removed is still counted for that month.

These limits are enforced in the database (`synqora_study_begin()`, migration `20261214143034_synqora_studies.sql`).

## Cost

DukaanSathi itself runs no AI for the study and uses no credits. Synqora's own cost (Claude, web research) is
capped on Synqora's side (`SYNQORA_MAX_SPEND_INR`). The price for owners is the owner's decision before switching
on (`docs/SYNQORA_INTEGRATION_PLAN.md`, section 6).

## Synqora's side (built 2026-12-15)

In the Synqora repository, `src/api/` (served by `synqora serve`, on the same port as `/health`):

- `signature.ts`: the same `v1=` HMAC-SHA256 of `"<timestamp>.<raw body>"`, 300 s window, constant-time check.
- `study-api.ts`: checks, in order: POST only (405), body at most 32 000 bytes (413), signature (401), JSON (400);
  `/api/forget` → 204 (also for an unknown id); `/api/study` → strict request and intake schemas (an extra field,
  such as a phone number or the owner's name, is 400), `callbackUrl` must equal `SYNQORA_DUKAANSATHI_CALLBACK_URL`
  (400), no Claude → 503 (unless `SYNQORA_STUDY_OFFLINE=on`, for tests), 20 or more waiting → 429, a request id seen
  before → 409, else 202.
- `study-requests.ts`: the waiting list in Synqora's SQLite database. The intake is deleted once the study is
  written, the study once the callback succeeded; a request open for 2 hours is given up with its data deleted;
  finished rows (id and status only) are removed after 30 days.
- `study-worker.ts`: one study at a time (Discovery, India Post pincode lookup, Market Research written in the
  intake's language); the study is cut to the limits above (competitors 15, sources 20, lists 12, text 2000) and
  Synqora's own source names are written in the shop's language; the callback is signed, `redirect: "error"`,
  15 s timeout; 2xx ends it, 4xx ends it (refused), 5xx or a network failure is tried again after 1, 5, 15 and
  30 minutes, never past 2 hours from the request. Logs hold only the first 8 characters of the request id.

Checked end to end on 2026-12-15 with both apps on one machine (Synqora in playbook mode, DukaanSathi with
`SYNQORA_PROVIDER=http`): study shown, removed and forgotten on both sides; with no Claude the request was refused
and DukaanSathi counted nothing.
