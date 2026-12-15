# Synqora ↔ DukaanSathi — integration plan (steps 2 and 3 of option A are built)

**Status: plan written 2026-12-14** on the owner's choice "Synqora integration" → "आधी फक्त योजना लिहा" (write the plan
first). Each step below needs the owner's go-ahead. **Update 2026-12-14: step 3 (DukaanSathi's side of option A) is
built in competitor features stage 19** ([COMPETITOR_FEATURES_STAGE_19.md](COMPETITOR_FEATURES_STAGE_19.md)); the
contract for step 2 is [SYNQORA_STUDY_API.md](SYNQORA_STUDY_API.md). **Update 2026-12-15: step 2 is built** in the
Synqora repository (branch `claude/dukaansathi-study-api`, not merged or deployed yet) and checked end to end with
both apps on one machine. Synqora itself is not connected yet.
Synqora was read from `nileshpote47-ui/Synqora-AI` at `3013330` (read-only).

## 1. Is Synqora running on the internet now?

**Not proven: the repository has everything needed to put it online, but nothing in it shows that it is online.**

- Ready to deploy: a `Dockerfile`, a Render blueprint (`render.yaml`: Singapore, Starter, 1 GB disk at `/data`, health
  check `/health`), a Marathi Railway guide (`docs/deploy-railway-mr.md`), and CI that builds the image and checks
  `/health`, the data volume and shutdown.
- No live address appears anywhere: the Railway guide uses the placeholder
  `https://synqora-ai-production-xxxx.up.railway.app`, and the tests use `synqora.example`.
- This build machine cannot reach Railway or Render addresses (network policy), so it could not check.

**For the owner to check (2 minutes):** open railway.app (or dashboard.render.com) → is there a project "Synqora"?
If yes, open `https://<its address>/health`: `"ok"` means it is running; `"whatsapp":{"ready":true` means the WhatsApp
bot is connected. If there is no project, Synqora is **not** deployed.

## 2. What each product is for (keep them separate)

| | DukaanSathi | Synqora |
|---|---|---|
| Who uses it | The shop owner, every day, on the phone (Lite/Pro app) | The shop owner, through WhatsApp chat (Marathi) and a token dashboard |
| What it does | Profile, posts, posters, reels, website, customers, offers, reminders, review replies | Studies the business (market, competitors near the pincode), proposes an AI "team" of agents, runs their routines, asks the owner for approvals, daily report |
| Data | Supabase (RLS per owner) | One SQLite file per server (`/data`) |
| AI | Gemini through `services/ai/` (credits per plan) | Claude (`SYNQORA_API_KEY`), budget cap `SYNQORA_MAX_SPEND_INR` |
| Channel | Web app (PWA) | WhatsApp Cloud API (needs a Meta-approved number) |

The plan keeps this split. DukaanSathi stays the place where things are made and published. Synqora is an
**advisor** whose suggestions reach DukaanSathi only as drafts that the owner approves. Neither app writes straight
into the other's database.

## 3. Three ways to connect (in the order I recommend)

### A. "Synqora अभ्यास" — the market study from the DukaanSathi profile (recommended first)

The owner taps "माझ्या व्यवसायाचा अभ्यास करा" in DukaanSathi. After a consent screen that lists exactly what is
sent, DukaanSathi sends the shop's **business details only** to Synqora. Synqora runs Discovery + Market Research,
and DukaanSathi shows the study (competitors nearby, demand, gaps, opportunities) as a read-only page.

- What is sent (the owner's own saved details, mapped to Synqora's `BusinessIntake`): `business_name` →
  `businessName`, `description` → `description`, `pincode`, `village`/`taluka`/`district` → `area`/`city`, offerings →
  `products`, `target_customers` → `customers`, `content_language` → `language`.
  **Never sent:** phone, email, WhatsApp number, UPI ID, customers (`whatsapp_contacts`), birthdays, owner's name,
  login details.
- Why first: it adds something DukaanSathi does not have (a market study), it needs no WhatsApp number, and the flow
  is one-way and easy to check.

### B. Ideas → DukaanSathi drafts

Synqora's agents (for example "WhatsApp Marketing Agent", "Google Profile & Reviews Manager") suggest posts and
offers. Synqora sends each one to DukaanSathi as a **suggested idea**, and the owner opens it in Create and makes the
post there, with the usual credit. Nothing is generated or published without the owner's tap. This keeps the AI rule:
DukaanSathi generates only on an explicit owner action, and Autopilot remains the only exception.

### C. One WhatsApp for both (later)

The Synqora WhatsApp bot answers "आजची पोस्ट?" with a link into DukaanSathi. This needs Synqora's WhatsApp number to be
live (Meta-approved number, display name, payment method, template). DukaanSathi has **no** WhatsApp sending of its
own (CLAUDE.md: no WhatsApp reminders until there is an approved number and template), so this comes only after
Synqora's number is live.

**Not recommended:** a shared database, Synqora reading DukaanSathi's Supabase, or DukaanSathi running Synqora's
agents inside Vercel. Each breaks the owner-only RLS model, or puts long-running agent work on short serverless
functions.

## 4. How the data would flow (option A)

```
Owner taps "अभ्यास करा" ─► consent screen (what is sent) ─► Server Action (session re-checked, owner's business
resolved on the server) ─► services/synqora/ (interface; mock in tests) ─► HTTPS POST to Synqora /api/study
(signed: HMAC-SHA256 of the body + time, shared secret) ─► Synqora queues Discovery + Market Research
◄─ Synqora calls back DukaanSathi /api/synqora/callback (same signature) with the study JSON
─► saved in a new table synqora_studies (owner_id, business_id, study jsonb, created_at; RLS: owner reads own)
─► page "/dashboard/study" shows it; "Coming soon" until Synqora's address and secret are set
```

## 5. Security and privacy rules for the build

- **Only behind an interface:** `services/synqora/` (`getSynqoraProvider()`: `http` and `mock`), like the other
  vendors; tests use `SYNQORA_PROVIDER=mock`, never a real Synqora or Claude call.
- **Secrets server-only:** `SYNQORA_URL`, `SYNQORA_SHARED_SECRET` in Vercel (never `NEXT_PUBLIC_*`); Synqora keeps the
  same secret. Every request and callback is signed and carries a time (rejected if older than 5 minutes); the callback
  route accepts only a study for a request DukaanSathi made (`request_id` stored first).
- **Owner first:** the owner's business is resolved on the server from the session, never from the browser. The
  consent text is shown each time, and a study can be deleted (a row in DukaanSathi, plus Synqora's `forget`).
- **Minimum data:** only the fields in section 3A. No customers or phone numbers ever leave DukaanSathi.
- **Privacy policy:** one new paragraph (what is sent to Synqora, why, how to delete), the same as for the other
  services.
- **Rate limit:** one study per shop per month (like the Google nearby comparison), claimed in the database first and
  given back only when Synqora did not answer.
- **No fake features:** until Synqora is live, the button shows "लवकरच".

## 6. Cost (to decide before building)

- **Claude (Synqora):** a live study uses web research plus the study write-up. Synqora caps total spend with
  `SYNQORA_MAX_SPEND_INR` and each agent's monthly budget. The real ₹ per study should be measured on 3 test shops
  before the price is set. Offline mode (built-in playbooks, marked "अंदाजित") costs nothing.
- **Hosting:** Railway (about US$5 a month plus use) or Render Starter (about US$7 a month plus a 1 GB disk). One
  always-on server is needed for Synqora's scheduler.
- **DukaanSathi:** no extra cost (one table, one route, one page).
- **Plan idea (owner to decide):** the study on Growth/Premium, or as a one-time product in `billing_products`
  (prices are data, never hard-coded).

## 7. Steps (each one only after the owner says go)

1. **Owner:** confirm whether Synqora is deployed (section 1). If not, deploy it with `docs/deploy-railway-mr.md`;
   WhatsApp can wait, because option A does not need it.
2. **Synqora repo (done 2026-12-15, branch `claude/dukaansathi-study-api`):** `POST /api/study`, `POST /api/forget`
   and the signed callback (intake-only, strict schemas, details deleted after use), plus 15 tests; privacy policy,
   README and the Marathi deploy guide updated. The owner merges the branch and deploys.
3. **DukaanSathi stage (done, stage 19):** `services/synqora/` (http + mock), migration `synqora_studies` + pgTAP, consent screen,
   Server Action, callback route, study page, words mr/hi/en, privacy paragraph, unit + e2e (mock), phone check. Then
   deploy with the button showing "लवकरच" until the secret is set.
4. **Switch on:** set `SYNQORA_URL` and `SYNQORA_SHARED_SECRET` in Vercel and Synqora, run one study for a test shop,
   check the spend, then for real shops.
5. **Later:** option B (ideas as drafts), then option C (shared WhatsApp) once Synqora's number is approved.

## 8. Open decisions for the owner

1. Is Synqora deployed (Railway or Render)? What is its address?
2. Which comes first: A (market study, recommended), B (ideas as drafts) or C (WhatsApp)?
3. Who pays for the study: included in Growth/Premium, a one-time price, or free in offline (playbook) mode only?
4. ~~Should I be given write access to the Synqora repository for step 2?~~ Given on 2026-12-15; step 2 is built on a branch.
