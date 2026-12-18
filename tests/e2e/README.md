# End-to-end tests

Playwright tests in `foundation.spec.ts` (Phase 1), `content.spec.ts` (Phase 2), `ai.spec.ts` (Phase 3), `media.spec.ts` (Phase 4) and `billing.spec.ts` (Phase 5) drive the real app in a phone-sized browser and talk to the real Supabase project, so RLS is tested for real.

## Run

```bash
npm run build && AI_PROVIDER=mock MEDIA_PROVIDER=mock STOCK_PROVIDER=mock TRANSLATE_PROVIDER=mock BILLING_PROVIDER=mock BILLING_MOCK_WEBHOOK_SECRET=<random> npm start   # mock providers
E2E_USER_A_EMAIL=... E2E_USER_A_PASSWORD=... \
E2E_USER_B_EMAIL=... E2E_USER_B_PASSWORD=... \
npm run test:e2e -- --trace off
```

If the browser can reach Supabase only through an outbound proxy, also set `E2E_BROWSER_PROXY` (e.g. to `$HTTPS_PROXY`); the media tests load signed image URLs from Supabase Storage.

The billing tests also need `BILLING_MOCK_WEBHOOK_SECRET` in the test environment and the SAME value stored in Supabase Vault as `mock_webhook_secret` while they run (`select vault.create_secret('<random>', 'mock_webhook_secret')`). Afterwards **delete** it (`delete from vault.secrets where name = 'mock_webhook_secret';`): without the secret, mock payment events are refused (`not_configured`), so production never accepts them.

Without the `E2E_USER_*` variables, only the signed-out tests run. Set `E2E_BASE_URL` to test a deployed site. Against the deployed site run only suites that need no mock provider (e.g. the `competitor-stage-*` specs and `feature-cleanup.spec.ts`, with `E2E_PROFILE_JOURNEY=1`, as production has `LITE_MODE=on`). Never run `profile-journey.spec.ts`, `setup-journey.spec.ts` or any other suite that presses an AI, picture, video or voice button there: production uses the real, paid providers.

## Test users

Two **confirmed** users who have **no business yet**. Never use real customer accounts, and never commit the passwords.

Easiest: create them in Supabase → Authentication → Users → "Add user" with "Auto confirm user" ticked, with a display name in user metadata (`{"full_name": "E2E Owner A"}`), or via SQL with a confirmed `email_confirmed_at`.

`content.spec.ts` creates and deletes its own businesses and content. Reset the users before each full run anyway (the Phase 1 journey creates businesses). Run this in the Supabase SQL editor:

```sql
delete from public.businesses
where owner_id in (select id from auth.users where email in ('<user-a-email>', '<user-b-email>'));
update public.profiles set preferred_language = 'en'
where user_id in (select id from auth.users where email in ('<user-a-email>', '<user-b-email>'));
```

Delete the test users afterwards (Authentication → Users) if they were created in production.

## Publishing (Phase 6)

Start the app with mock social providers as well:
`PUBLISHING_PROVIDER=mock PUBLISHING_SERVER_SECRET=<the Vault value of publishing_server_secret> SOCIAL_TOKEN_ENCRYPTION_KEY=<32 random bytes, base64> META_APP_SECRET=<any test value>`,
and give the test runner the same `PUBLISHING_SERVER_SECRET` and `META_APP_SECRET`. No real platform is called:
the mock OAuth dialog redirects straight back, and captions containing `[mock:rate_limit]`, `[mock:expired]`,
`[mock:permission]`, `[mock:reject]`, `[mock:timeout]` or `[mock:malformed]` choose the provider outcome.
In mock mode the scheduler endpoint never runs jobs, so a local test server cannot touch real owners' scheduled posts.

## Analytics & admin (Phase 7)

`tests/e2e/analytics.spec.ts` runs with the publishing mock setup above. The admin test also needs `E2E_ADMIN=1` and test user A temporarily listed as an admin:
`insert into public.admin_users (user_id, note) select id, 'TEMPORARY e2e admin' from auth.users where email = '<E2E_USER_A_EMAIL>';`
Remove it afterwards: `delete from public.admin_users where note like 'TEMPORARY e2e admin%';`

## Hardening (Phase 8)

`tests/e2e/hardening.spec.ts`: health check, security headers, robots/sitemap/icon and landing copy, forged webhook and scheduler calls, signed-out access to private pages and APIs, and malformed or foreign IDs (another owner's content cannot be read, changed or deleted). The first five tests need no test users. Burst limits (`lib/config/rate-limits.ts`) are generous enough for the full suite; a whole run stays well below them.

## Publishing suite on Premium

Channels and accounts per post are plan data (Free: one Facebook Page or Instagram account; Starter: Facebook,
Instagram, Google Business Profile; Growth/Premium: every channel). `plan-channels.spec.ts` checks the Free rules
on every run. `publishing.spec.ts` connects every channel and posts to several accounts, so it needs a Premium
subscription for user A, which the browser cannot create. Run it with `E2E_PLAN=premium`; its setup prints the
new business id and waits (up to 6 minutes) while the operator adds a temporary subscription in the SQL editor.
That wait happens in the setup hook, which by default has only the 60-second test timeout, so run the Premium suites
(`publishing`, `autopilot`, `ai-video`, `reel-video`) with `--timeout 400000` to give the operator time:

```sql
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end)
select b.id, b.owner_id, (select id from public.billing_plans where slug = 'premium'), 'ACTIVE', 'mock', 'TEMP-e2e-premium-' || b.id, now(), now() + interval '1 day'
from public.businesses b join auth.users u on u.id = b.owner_id where u.email = '<E2E_USER_A_EMAIL>';
```

The suite deletes the shop at the end, which also removes this subscription. Without `E2E_PLAN=premium` the
suite is skipped. `autopilot.spec.ts` works the same way and also needs the app started with
`AUTOPILOT_TEST_CLOCK=1` (a fixed "now" for the generator; ignored in production). In that mode the generator
prepares only the shop named in the request (`businessId`): a local server shares the database with real shops.

## Festival offer (competitor features stage 5)

`competitor-stage-5.spec.ts` checks the festival window for today on any server (production included). The full
journey (Home card, picture with the offer, status size, one wa.me link per customer with the stop line) needs a
festival nearby: start the app with `FESTIVAL_TEST_TODAY=2026-12-20` (Christmas 5 days away; ignored on every Vercel
deployment) and run with `E2E_FESTIVAL_TODAY=2026-12-20`.

## Reminders (competitor features stage 7)

`competitor-stage-7.spec.ts` needs the reminders migration and `PUBLISHING_SERVER_SECRET` (the Vault value) in the
runner. The sending check runs only against a local server started with `EMAIL_PROVIDER=mock PUSH_PROVIDER=mock
REMINDERS_TEST_CLOCK=1` and the same secret, with `E2E_REMINDERS_TEST_CLOCK=1` in the runner: the test fixes "now" one
day before the test shop's trial ends and only that shop is reminded (nothing is really sent). On any other server
the run is checked only for refusing callers without the secret; the stop page, the Settings tick and saving a phone
work everywhere.

## Daily post reminder (competitor features stage 9)

`competitor-stage-9.spec.ts` needs the daily post reminder migration and `PUBLISHING_SERVER_SECRET` in the runner.
The Home line and the Settings choice work everywhere; the sending check runs only against a local server started
with `PUSH_PROVIDER=mock REMINDERS_TEST_CLOCK=1` and the same secret, with `E2E_REMINDERS_TEST_CLOCK=1` in the
runner: it saves a test phone and 8 am for the test shop, then runs the hour at fixed India times (only that shop;
nothing is really sent).

## Google review reply (competitor features stage 10)

`competitor-stage-10.spec.ts` runs only against a local server started with `AI_PROVIDER=mock` (it is skipped for
any other `E2E_BASE_URL`: AI writing on production is a paid service). It passes with `LITE_MODE` on or off. A
review containing `[mock:fail]` simulates an AI outage; the test checks that the AI post is given back.

## Website visits (competitor features stage 16)

`competitor-stage-16.spec.ts` always checks that a draft website counts nothing (works against any server; the shop
address part runs only on a local server, through `<slug>.localhost`). Its second test needs a **published** website of
test user A, which owners cannot make without paying; prepare one with SQL (Supabase SQL editor) before the run: a shop
for user A, a `business_setup` row (`setup_path = 'MANUAL'`) and a `shop_websites` row with `status = 'PUBLISHED'`, a
snapshot (copy one made by the website preview of a test shop), `approved_at`/`published_at` = now and
`paid_until` = now + 1 year. Run with `E2E_VISITS_SLUG=<that slug>`, and on its own: the other suites' clean-up deletes
user A's shops. Afterwards delete that shop (`delete from public.businesses where id = '<id>'` removes the website and
its visit numbers) and check `shop_website_visits` has no rows of the test users.

## Weekly summary (competitor features stage 18)

`competitor-stage-18.spec.ts` needs the weekly summary migration and `PUBLISHING_SERVER_SECRET` in the runner. The
page, the Settings choice and the owner's own numbers work everywhere; the sending check runs only against a local
server started with `PUSH_PROVIDER=mock REMINDERS_TEST_CLOCK=1` and the same secret, with
`E2E_REMINDERS_TEST_CLOCK=1` in the runner: it saves a test phone, then runs fixed Mondays (the shop is new, so the
first summary comes the Monday after this week; only that shop; nothing is really sent).

## Synqora study (competitor features stage 19)

`competitor-stage-19.spec.ts` needs the `synqora_studies` migration. Its first test (the page says "Coming soon" and
the callback answers 404) runs against any server without Synqora settings, including production. The other tests run
only with `E2E_SYNQORA_SECRET` in the runner and a local server started with `SYNQORA_PROVIDER=mock` and
`SYNQORA_SHARED_SECRET` set to the same value (a random test value of at least 32 characters, never a real one): they
sign callbacks with it. Against a server without Synqora settings (production, or a local server started without them)
leave `E2E_SYNQORA_SECRET` unset: with it, the tests expect Synqora on, while the closed callback rightly answers 404. A description containing `[mock:fail]` makes the test Synqora refuse a request. User A may
tap "start" only 5 times in 10 minutes (`synqora_study`), so wait before running it again.

## Reel video

`reel-video.spec.ts` renders real MP4 files in the test browser (WebCodecs H.264; Chromium on Linux has no AAC
encoder, so voiced videos carry Opus sound and the Instagram rule is exercised). It needs the app started with
`VOICE_PROVIDER=mock` and `PUBLISHING_PROVIDER=mock`. Without `E2E_PLAN` it runs on the Free plan (make, remake,
security, Facebook Reel); with `E2E_PLAN=premium` (temporary subscription as above) it also posts a Facebook Reel
and a YouTube Short at once and checks that Instagram refuses Opus sound.

## One app, sign-up and mobile sign-in (Phase 10 Stage C, feature cleanup stage 3)

Since feature cleanup stage 3 (owner's choice 2026-12-17) there is one app for every owner: no Lite | Pro switch, no
Lite home and no "This is in Pro" screen. `LITE_MODE` now only chooses the sign-up: `on` (as in production) = one
question per screen (`/profile/*`), else the older wizard (`/onboarding`). Tell the runner which one the server has:

| Suite | Server | Runner |
|---|---|---|
| Every suite above, incl. `foundation.spec.ts` (old onboarding wizard) | `LITE_MODE` unset | — |
| `profile-journey.spec.ts` (profile one question per screen, the full menu and Home's next step, no Pro gate, one answer changed from My Dukaan, offerings RLS) | `LITE_MODE=on`, `AI_PROVIDER=mock`, `MEDIA_PROVIDER=mock` | `E2E_PROFILE_JOURNEY=1` (skipped without it) |
| `setup-journey.spec.ts` (choice, Google, Review QR, Facebook/Instagram, website preview/approval, "All done!", ask box, isolation) | either; `PUBLISHING_PROVIDER=mock`, `AI_PROVIDER=mock` and the server secret. Starts from Home's "Let's do this now" card | — |
| `setup-meta-pending.spec.ts` (Meta app not Live: Facebook/Instagram "Waiting for Facebook's approval", never Done; Google + Review QR finish a Manual setup) | `META_APP_LIVE=off`, `PUBLISHING_PROVIDER=mock`, `AI_PROVIDER=mock` and the server secret | `E2E_META_PENDING=1` (skipped without it; `setup-journey.spec.ts` is skipped with it) |
| `competitor-stage-15.spec.ts` (words kept without a net) and `competitor-stage-26.spec.ts` (WhatsApp step) | either; the parts on the one-question profile pages run only with `LITE_MODE=on` | `E2E_PROFILE_JOURNEY=1` when the server has `LITE_MODE=on` |
| `feature-cleanup.spec.ts` (hidden and removed pages send the owner on, nothing links to them, no customer groups, birthdays or last visit, merged tabs) | either; also safe on production | — |
| `phone-sign-in.spec.ts` | either; with `PHONE_LOGIN=on` and the server secret (`PUBLISHING_SERVER_SECRET`) it also checks the mobile steps | `E2E_PHONE_LOGIN=1` when the server has `PHONE_LOGIN=on` |

Hidden features (`lib/config/hidden.ts`: birthdays, customer groups, the customer file, last visit, the "come back"
message, nearby shops, the Synqora study) keep their suites; they are skipped while the feature is hidden and run
again as soon as the owner shows it (helpers `isHiddenPage()` and `customerExtrasShown`).

The helpers sign in through `/login?with=email`, so every suite works whether or not mobile sign-in is on.

The full mobile sign-in test also needs a **Supabase test number** (Authentication → Sign In / Providers → Phone →
"Test phone numbers and OTPs") with its fixed code: set `E2E_TEST_PHONE` (e.g. `+919900000001`) and `E2E_TEST_OTP`.
Supabase never sends an SMS to a test number. **Never use a real mobile number in tests**: each code sent is a real,
paid SMS, and the per-number limits (`lib/config/rate-limits.ts`) would block it after three codes.
Our own code limits count test numbers too, so run the mobile test at most three times in 15 minutes per test number.

## Lite payment, website year, free Starter month (Phase 10, Stage E)

`stage-e-payments.spec.ts` runs against a server with `BILLING_PROVIDER=mock` (no real money):

| Test | Needs |
|---|---|
| Choice screen (price from `billing_products`, "own name — लवकरच", the free-month rule), a failed test payment changes nothing, the Manual shop's "move to Automatic" card, owners cannot write orders / the Automatic path / the website year / prices / the free month, the other owner sees nothing | `E2E_USER_*` only |
| Pay ₹1,049 → signed `order.paid` → Automatic path → website public with a paid year (~365 days, ₹199 not due) → Billing names the one-time payment | `E2E_PAID_WEBHOOKS=1` **and** the test webhook secret in Vault as `mock_webhook_secret` while it runs (as for the billing tests above; delete it afterwards) |

The free Starter month is checked by `supabase/tests/database/lite_payment.test.sql` and the unit tests, because finishing the
setup needs every step done (real Google, Facebook and Instagram proof). Domains: only the mock registrar exists
(`DOMAIN_PROVIDER=mock`, never in production); the app shows "own name — लवकरच".
