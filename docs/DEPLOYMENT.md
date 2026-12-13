# Deployment

How Dukaan Sathi is built, configured and deployed. Security model: [SECURITY.md](SECURITY.md). Day-to-day operations: [OPERATIONS.md](OPERATIONS.md).

## Production at a glance
| Part | Where | Notes |
|---|---|---|
| App | Vercel project `dukan-sathi` → **https://dukan-sathi-nine.vercel.app** | Next.js 16, Node 22, functions pinned to **Mumbai (`bom1`)** by `vercel.json`, next to the database |
| Database, auth, storage | Supabase project `dukaan-sathi` (`vqlojnnhefjrozwttkgz`), region `ap-south-1` (Mumbai), Postgres 17 | Free plan today — see [Launch checklist](#launch-checklist) |
| Scheduler | Supabase `pg_cron` job `publishing-runner` (every minute) → `pg_net` → `POST /api/publishing/run` only when a post is due | No Vercel cron needed |
| Reminders | Supabase `pg_cron` job `reminders-daily` (04:17 UTC = 09:47 India time) → `POST /api/reminders/run` (URL from Vault `publishing_runner_url`, same secret) only when a website year, free month or trial ends soon | Emails need `RESEND_API_KEY` |
| AI text | Google Gemini (`AI_MODEL=gemini-3.5-flash-lite`) | |
| AI pictures | Off (`MEDIA_PROVIDER` unset); posters from templates + uploaded photos work | Set `MEDIA_PROVIDER=gemini` to enable (may need a paid Gemini tier) |
| Direct posters | OpenAI `gpt-image-2.6-sunburst` (~$0.04 each), limits Free 3 / Starter 30 / Growth 70 per month | Owner must confirm text before publishing |
| Payments | Razorpay **live mode** on Production (2026-12-04); Preview stays on test mode | First real ₹199 Starter payment verified 2026-12-04 (captured; live webhooks signed and processed) |
| Social | Meta app in **development mode** (Facebook Pages + Instagram) | App Review is a launch step; WhatsApp / Google not configured |

## Local development
```bash
npm install
cp .env.example .env.local      # fill in the values (placeholders only in the example)
npm run dev                      # http://localhost:3000
npm run check                    # lint + typecheck + unit tests + build
```
Tests never call paid APIs: run the app with `AI_PROVIDER=mock MEDIA_PROVIDER=mock BILLING_PROVIDER=mock PUBLISHING_PROVIDER=mock` for end-to-end tests ([tests/e2e/README.md](../tests/e2e/README.md)). Every mock provider refuses to run when `VERCEL_ENV=production`.

## Environment variables
All are documented in `.env.example` (placeholders only). Real values live in `.env.local` (git-ignored) and in Vercel → Project → Settings → Environment Variables. Mark every secret **Sensitive**.

| Variable | Scope | Production | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | set | Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public | set | Publishable key (RLS protects data) |
| `NEXT_PUBLIC_SITE_URL` | public | set (production only) | App origin for email links, OAuth redirects, sitemap; falls back to the Vercel production URL |
| `AI_PROVIDER`, `AI_MODEL` | server | set | `gemini` + model |
| `GEMINI_API_KEY` | server secret | set | Gemini (text, and pictures if enabled) |
| `MEDIA_PROVIDER`, `MEDIA_MODEL` | server | unset | AI pictures off |
| `OPENAI_API_KEY` | server secret | set (Production + Preview) | Direct posters (GPT Image); set a monthly budget in the OpenAI dashboard |
| `DIRECT_POSTER_PROVIDER`, `DIRECT_POSTER_MODEL` | server | unset | Defaults: `openai` when the key is set, `gpt-image-2.6-sunburst` |
| `SARVAM_API_KEY` | server secret | set (Production + Preview) | Reel voiceovers (Sarvam Bulbul v3, ~₹3 per 1,000 characters); top up credits at sarvam.ai — when credits run out voiceovers fail safely and are not charged |
| `VOICE_PROVIDER`, `VOICE_MODEL` | server | unset | Defaults: `sarvam` when the key is set, `bulbul:v3`; `mock` only for tests |
| `TRANSLATE_PROVIDER` | server | unset | Marathi/Hindi free-photo search words → English (Sarvam Translate, same key, ₹2 per 1,000 characters, cached 30 days). Default `sarvam` when the key is set; `mock` only for tests |
| `PIXABAY_API_KEY` | server secret | set (Production + Preview) | Free stock photos (Pixabay, 100 requests/minute for the whole app; searches cached 24 h) |
| `STOCK_PROVIDER` | server | unset | Default `pixabay` when the key is set; `mock` only for tests |
| `VIDEO_PROVIDER`, `VIDEO_MODEL` | server | unset | Premium AI video clips (Google Veo, same `GEMINI_API_KEY`, ~₹35 per 8 s clip). Defaults: `veo` when the key is set; the Veo Lite model the key can use is found automatically (if the key lists none, `veo-3.1-lite-generate-preview` is tried and Google's reason is logged). **Veo needs the Gemini API paid tier** (billing on the key's Google project); `mock` only for tests |
| `BILLING_PROVIDER` | server | `razorpay` | |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | server secret | Production: live keys (2026-12-04, entered by the owner); Preview: test keys | |
| `RAZORPAY_PLAN_STARTER`, `RAZORPAY_PLAN_GROWTH`, `RAZORPAY_PLAN_PREMIUM` | server | Production: live plans; Preview: test plans | Razorpay monthly plans (₹199 / ₹499 / ₹999); amounts are re-checked against `billing_plans` at checkout (a mismatch is refused) |
| `RAZORPAY_WEBHOOK_SECRET` | server secret | optional | Authoritative copy is Vault `razorpay_webhook_secret` |
| `PUBLISHING_SERVER_SECRET` | server secret | set | Same value as Vault `publishing_server_secret` |
| `SOCIAL_TOKEN_ENCRYPTION_KEY` | server secret | set | AES-256-GCM key for stored social tokens; changing it disconnects every account |
| `META_APP_ID`, `META_APP_SECRET`, `META_LOGIN_CONFIG_ID` | server secret | set | Facebook Login for Business |
| `META_WHATSAPP_CONFIG_ID`, `META_WEBHOOK_VERIFY_TOKEN` | server | unset | WhatsApp ("Not set up yet") |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | server secret | set (Production + Preview, 2026-11-22) | Google Business Profile / YouTube OAuth client (project "Dukaan Sathi", Testing status); Business Profile API access requested separately |
| `GBP_API_ACCESS` | server | unset | Set to `approved` once Google grants Business Profile API access; until then Google Business Profile shows "Coming soon" (YouTube unaffected) |
| `RESEND_API_KEY` | server secret | **not set yet** (owner's step, stage 7) | Renewal reminder emails through Resend ("Sending access", domain `dukaansathi.co.in`). Unset = no reminder emails; in-app reminders and phone notifications still work |
| `EMAIL_FROM` | server | unset | Default `Dukaan Sathi <no-reply@dukaansathi.co.in>`; replies go to `SUPPORT_EMAIL` |
| `EMAIL_PROVIDER`, `PUSH_PROVIDER`, `REMINDERS_TEST_CLOCK` | server | unset | Tests only (`mock`, `1`); refused in production. Phone notifications need no key: the push keys come from `PUBLISHING_SERVER_SECRET` |
| `GOOGLE_PLACES_API_KEY` | server secret | **not set yet** (owner's step, stage 8) | Google Places API (New) key, restricted to Places API (New), for comparing a shop with nearby shops. Unset = the page says "Coming soon" |
| `PLACES_PROVIDER` | server | unset | Tests only (`mock`); refused in production. Unset = Google when `GOOGLE_PLACES_API_KEY` is set |
| `SUPPORT_EMAIL` | server (not secret) | set | Support and data-deletion email on `/privacy`, `/terms`, `/contact` and the footer (pages are static: redeploy after changing) |
| `BUSINESS_LEGAL_NAME`, `SUPPORT_PHONE`, `BUSINESS_ADDRESS` | server (not secret) | set (Production + Preview, 2026-12-03) | Operator name, phone and address on `/contact` (name also in the footer and `/about`; hidden when it is just "Dukaan Sathi"). Razorpay's website check looks for them; empty ones are hidden. Redeploy after changing |

Only the three `NEXT_PUBLIC_` variables reach the browser. There is no Supabase service-role key anywhere in the app. Preview deployments are protected by Vercel Authentication and have no `NEXT_PUBLIC_SITE_URL` (they fall back to the production URL for links).

### Supabase Vault secrets (not in git)
| Name | Used by |
|---|---|
| `publishing_server_secret` | All secret-gated publishing/analytics functions; same as `PUBLISHING_SERVER_SECRET` |
| `publishing_runner_url` | `pg_cron` scheduler target (`https://<app>/api/publishing/run`) |
| `razorpay_webhook_secret` | `billing_process_webhook()` signature check |
| `mock_webhook_secret` | **Must not exist in production.** Created only for a test run and deleted afterwards (without it, mock payment events are refused as `not_configured`) |

## Supabase setup (new environment)
1. Create the project (region `ap-south-1`).
2. Apply migrations in order: `npx supabase link --project-ref <ref>` then `npx supabase db push`. All schema — tables, RLS policies, indexes, functions, the storage bucket, plans/entitlements seed data and the `pg_cron` job — is in `supabase/migrations/`.
3. Create the Vault secrets above (`select vault.create_secret('<value>', '<name>')`).
4. Authentication → URL Configuration: Site URL = app URL; Redirect URLs: `<app>/auth/confirm`.
5. Authentication → Emails: custom SMTP for real users, then turn **Confirm email** on.
   - **Production (checked 2026-12-09):** custom SMTP through Resend (`smtp.resend.com:465`, user `resend`, sender `no-reply@dukaansathi.co.in`, name `Dukaan Sathi`), **Confirm email on**, "emails per hour" 100, Site URL `https://dukaansathi.co.in`, Redirect URLs `https://dukaansathi.co.in/**`. Resend shows the domain `dukaansathi.co.in` as **verified** (region `ap-northeast-1`) and has delivered mails since 2026-12-04. DNS (Vercel): Resend DKIM `resend._domainkey`, `send` / `rsend`, and `_dmarc` TXT `v=DMARC1; p=none;` (added 2026-12-09, report-only: it blocks nothing).
   - **Email links work on any phone or browser** (2026-12-09): the Confirm signup, Reset Password and Change Email templates link straight to the app with a token hash instead of `{{ .ConfirmationURL }}` (that default link only works in the browser that asked for it, which fails when Gmail opens links in its own browser). `app/auth/confirm/route.ts` handles both kinds of link:
     - Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
     - Reset Password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
     - Change Email: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/dashboard/settings`
   - **Checked on production 2026-12-09** with a throwaway account (deleted afterwards): sign-up showed "Check your email"; the mail arrived in the Gmail **Inbox** from "Dukaan Sathi"; its link, opened in a different browser, confirmed the address and opened onboarding. "Forgot password" mail: Resend reported it **delivered**, its link (different browser) opened the new-password screen, the new password saved and the dashboard opened. That reset mail did not show in Gmail's Inbox (most likely Spam); the owner's own reset mails of 2026-12-06/07 were also delivered by Resend but not found in the Inbox. Marking them "Not spam" helps; the new DMARC record should too.
   - The app's "Check your email" screens (sign-up and Forgot password) say the link opens on any phone or computer and point to Spam/Promotions (`auth.checkEmailBody`, `auth.forgotSentBody`, `auth.forgotSpamHint`).
   - Not checked live: the Change Email mail (only phone-only accounts add an email, and phone sign-in is off).
   - Why it mattered (2026-12-06): before custom SMTP, Supabase's built-in test sender sent at most 2 emails an hour, only to the project team's own addresses, from a shared address that Gmail often puts in Spam.
   - New environment: in Resend → Domains check the domain is **Verified**; connect via Resend → Settings → **Integrations → Supabase**, or Supabase → Authentication → Emails → **SMTP Settings** with the values above and a Resend API key with sending access as the password (typed only there); raise "emails per hour"; set the three templates above.
6. Authentication → Passwords: enable leaked-password protection (Pro plan).
7. Grant the first admin with SQL (see [SECURITY.md](SECURITY.md#admin)).
8. Regenerate types after schema changes: `npm run db:types`; check Advisors → Security and Performance.

The production migration history matches `supabase/migrations/` file for file (checked in Phase 8; one index migration that had been run in the SQL editor was recorded in the history).

## Vercel deployment
- Git integration: every push to `main` deploys production; other branches get protected preview deployments. Build command `next build` (default), output default, Node 22.x.
- `vercel.json` pins functions to `bom1` (Mumbai). Long-running functions set `maxDuration` in code (scheduler 120 s). Server Action bodies are limited to 4 MB (`next.config.ts`; Vercel's hard limit is 4.5 MB).
- Security headers (HSTS, nosniff, frame deny, referrer, permissions) come from `next.config.ts`.
- After each deploy: open `/api/health` (expect `{"status":"ok"}` and the new `release`), then the landing page and the dashboard.

## OAuth and webhook URLs
Replace `<app>` with the production origin: `https://dukaansathi.co.in` since 2026-12-01 (the old `https://dukan-sathi-nine.vercel.app` redirects pages to it; its API routes still work).

| Provider | Setting | Value |
|---|---|---|
| Supabase Auth | Site URL / Redirect URL | `<app>` / `<app>/auth/confirm` |
| Meta (Facebook Login for Business) | Valid OAuth Redirect URI | `<app>/api/social/meta/callback` |
| Meta | Deauthorize callback / Data deletion callback | `<app>/api/webhooks/meta/deauthorize` / `<app>/api/webhooks/meta/deauthorize?type=deletion` |
| Meta (WhatsApp) | Webhook callback URL | `<app>/api/webhooks/meta` (verify token = `META_WEBHOOK_VERIFY_TOKEN`) |
| Google OAuth | Authorized redirect URIs | `<app>/api/social/google_business_profile/callback`, `<app>/api/social/youtube/callback` |
| Razorpay | Webhook URL | `<app>/api/billing/webhooks/razorpay` (secret = Vault `razorpay_webhook_secret`); events: the subscription and payment events, plus `order.paid` for one-time fees (Phase 10 Stage E) |
| Scheduler | Vault `publishing_runner_url` | `<app>/api/publishing/run` |

## Razorpay
**Live mode on Production since 2026-12-04** (website verified by Razorpay; Contact, Refund, Shipping and About pages added for it). Preview keeps the test keys and test plans. Vault `razorpay_webhook_secret` now holds the **live** webhook secret, so test-mode webhooks (Preview) are refused until a separate secret is configured. Steps used to go live: create live plans with the same amounts as `billing_plans`, set live `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`/`RAZORPAY_PLAN_*` in Vercel (Production), add the live webhook with a new secret and store it in Vault (`vault.update_secret`), redeploy, then make one real low-value subscription and cancel it. Payment state changes only through signed webhooks (`billing_process_webhook`).

## Social providers
- **Meta**: the app is in development mode — only people with a role on the app can connect. For real customers: Business Verification + App Review for `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish`, `business_management`, then switch the app to Live. Submission pack (paste-ready texts, screencast script, reviewer steps): [META_APP_REVIEW.md](META_APP_REVIEW.md).
- **WhatsApp**: needs Tech Provider onboarding, an Embedded Signup configuration (`META_WHATSAPP_CONFIG_ID`), webhook verify token and approved marketing templates.
- **Google Business Profile / YouTube**: needs a Google Cloud OAuth client, Business Profile API access approval (Google requires the applicant's own verified Business Profile, active 60+ days, with a website) and OAuth verification (privacy policy `/privacy`, terms `/terms`, domain ownership in Search Console, scope justification and demo video). In Testing status at most 100 test users and refresh tokens expire after 7 days. YouTube publishing additionally needs reel video (MP4) export, which is not built yet.
- **Privacy Policy / Terms**: `/privacy` and `/terms` (also needed for Meta App Review: use `/privacy` as the privacy policy URL and its "Your choices and data deletion" section as the data-deletion instructions URL).
Until configured, each channel shows "Not set up yet" and cannot be selected.

## Monitoring
- Server logs are one JSON line per event (`lib/observability/log.ts`; credentials redacted). Vercel → Logs: filter `level:error` or a prefix such as `[publishing]`, `[billing]`, `[ai]`, `[unhandled]`.
- Unhandled server errors (pages, actions, routes) are logged by `instrumentation.ts` with the digest the user sees as "Reference: …" on the error page.
- Health: `GET /api/health` → 200 `{"status":"ok"}` / 503 when the database does not answer within 5 s. Point an uptime monitor (e.g. any free HTTP monitor) at it.
- Business-level health: `/admin/system` (failed publishing, stuck jobs, webhook failures, scheduler last run, failed AI/picture operations).

## Backups and recovery
- **Today (Free plan)**: Supabase Free projects have no dashboard backups or point-in-time recovery, and pause after a week of inactivity. Upgrade the organization to **Pro** before onboarding real customers (daily backups kept 7 days, no pausing; PITR is an add-on).
- Until then, or in addition, take a logical backup: `npx supabase db dump --linked -f backup.sql` (schema) and `npx supabase db dump --linked --data-only -f data.sql` (data); store outside the repo.
- Critical data: `auth.users`, `profiles`, `businesses`, `content_items`, `media_assets` + storage bucket `business-media`, `business_subscriptions`, `billing_payments`, `usage_ledger`, `social_accounts` + `social_account_credentials` (encrypted with `SOCIAL_TOKEN_ENCRYPTION_KEY` — keep the key with the backup or owners must reconnect), `publishing_jobs`, `whatsapp_contacts`, Vault secrets.
- Storage files are not in database dumps: download the `business-media` bucket separately (Supabase CLI/S3 API) if pictures must survive a project loss.
- Restore: create/restore the project, apply migrations, import data, recreate Vault secrets, update Vercel variables if the project URL changed, redeploy, check `/api/health`.
- Nothing in production depends on local developer files.

## Rollback
- **App**: Vercel → Deployments → previous production deployment → "Instant Rollback" (or promote it). Rollbacks do not touch the database.
- **Database**: migrations are forward-only. Write a new migration that reverses the change; never edit applied migrations or reset production. Phase 8's migration (`rate_limits`) is additive: rolling the app back leaves an unused table/function, which is harmless.
- **Provider configuration**: keep the previous values (Razorpay keys/plans, Meta settings) until the new ones are verified; to revert, restore the Vercel variables and redeploy.
- **Disable a failing integration quickly** (no feature-flag platform; these switches already exist):
  - AI text: unset `AI_PROVIDER` → "Not set up yet"; AI pictures: unset `MEDIA_PROVIDER`.
  - Payments: unset `BILLING_PROVIDER` → upgrade buttons disabled; existing plans keep working.
  - Publishing: unset `PUBLISHING_SERVER_SECRET` in Vercel → no new posts and the scheduler stops sending (queued posts wait); or `select cron.unschedule('publishing-runner')` in SQL to pause the scheduler only.
  - Reminders: unset `RESEND_API_KEY` in Vercel to stop emails only, or `select cron.unschedule('reminders-daily')` to stop reminder emails and notifications (the app's own reminders stay).
  - Nearby comparison: unset `GOOGLE_PLACES_API_KEY` in Vercel → the page says "Coming soon" and Google is not asked.
  - A single social channel: remove its provider credentials (e.g. `META_APP_SECRET`) → that channel shows "Not set up yet".
  Redeploy after changing variables.

## Launch checklist
| Area | Item | State |
|---|---|---|
| App | Production build passes; critical journeys pass (e2e) | ✅ |
| App | No known P0/P1 defects | ✅ |
| Security | Secrets, RLS, authorization, webhook verification, uploads reviewed | ✅ ([SECURITY.md](SECURITY.md)) |
| Database | Migrations match production; indexes reviewed; backup/recovery documented | ✅ |
| Operations | Structured logs, error monitoring, health check, deployment and rollback documented | ✅ |
| UX | Mobile and desktop, accessibility, en/mr/hi checked | ✅ |
| **Manual** | Supabase **Pro** plan (backups, no pausing) | ✅ 2026-12-09 (organization on Pro; database restarted on the larger compute size, app healthy) |
| **Manual** | Leaked-password protection (Authentication → Sign In / Providers → Email → "Prevent use of leaked passwords"); deploy the plain "leaked password" message first (`errors.leakedPassword`) | ✅ done 2026-12-09 (advisor cleared) |
| **Manual** | Custom SMTP (Resend) and "Confirm email" on, email links that work on any device, DMARC (Supabase setup → 5) | ✅ checked on production 2026-12-09 (sign-up and password reset, end to end). Reset mails may land in Gmail Spam: mark them "Not spam" |
| **Manual** | Razorpay **live** keys, plans and webhook | ✅ 2026-12-04 (first real ₹199 payment verified) |
| **Manual** | Meta Business Verification + App Review → Live mode | ⏳ owner |
| **Manual** | AI pictures: set `MEDIA_PROVIDER=gemini` (Production + Preview) and redeploy; until then plans show AI pictures as "Coming soon" | ✅ on in production (checked 2026-12-13: the pricing page lists "3 AI pictures a month" and up, without "Coming soon") |
| Billing | Paid prices final (Starter ₹199, Growth ₹499, Premium ₹999; migration `20261202051815_launch_readiness`) | ✅ (owner, 2026-12-02) |
| Optional | Custom domain `dukaansathi.co.in` (every URL above uses it; the old `*.vercel.app` address redirects pages to it) | ✅ live since 2026-12-01 |
| Optional | WhatsApp, Google Business Profile API | ⏳ owner (AI pictures: on, see above) |
| Optional | External uptime monitor on `/api/health` | ⏳ owner — steps in [UPTIMEROBOT.md](UPTIMEROBOT.md) (free UptimeRobot, chosen 2026-12-13) |
