# Competitor features stage 35 — yearly plans: 12 months for the price of 10

**Status: deployed to production 2026-12-16 (release `2673682`; production e2e stages 35 + 1 + 13 6/6 with Lite on, no runtime errors, test data cleaned up (0 left)).** The yearly checkout shows "लवकरच" until the owner creates the three yearly plans in Razorpay and adds their ids to Vercel (steps in the owner's steps doc).

## The request

Report feature 30. The owner answered on 2026-12-16 (AskUserQuestion): **"हो: 12 महिने = 10 महिन्यांची किंमत"**, and said they will make the Razorpay yearly plans themselves ("मी Razorpay वर वार्षिक प्लॅन बनवेन").

Yearly prices (plan data, `billing_plans.yearly_price_paise`):

| Plan | Monthly | Yearly | Saving |
|---|---|---|---|
| Starter | ₹199 | ₹1,990 | ₹398 |
| Growth | ₹499 | ₹4,990 | ₹998 |
| Premium | ₹999 | ₹9,990 | ₹1,998 |
| Free | ₹0 | — | — |

Other decisions were made on the owner's standing instruction "dont ask me do on your own". The owner can change any of them:

1. **Limits stay monthly.** A yearly plan gets the same AI posts and other limits, refilled on the 1st of every month (India time). Allowances were already per calendar month (`billing_ensure_allocation`), so nothing changes there.
2. **Monthly → yearly starts at once.** An owner on a paid monthly plan can take the same plan (or a higher one) for a year. The yearly plan starts when it is paid. The monthly Razorpay subscription is then cancelled by the existing rule in `services/billing/webhook.ts` (a new ACTIVE subscription cancels the ones it replaces at once). The button's hint says so.
3. **A paid yearly plan blocks a new plan until the year ends.** No upgrade or switch in the middle of a paid year (no part refunds to work out). Higher plans show "Your yearly plan is on until {date}". The server refuses too (`billing.error.yearlyActive`).
4. **The free Starter month can continue yearly.** Next to "keep Starter", the free month card offers "Keep Starter for a year — ₹1,990". As with monthly, Razorpay takes the first payment when the free month ends (`start_at`).
5. **The 7-day free trial stays monthly.** Its badge is hidden in the yearly view.
6. **Refund rule for a year** (my decision; extends the month rule): after cancelling, a yearly plan stays until the paid year ends. A year that has started is not refunded. Shown on the Refund policy and Terms pages (`policiesUpdated` 2026-12-16).
7. **Until the yearly Razorpay plans exist,** the yearly view shows the yearly prices and "वर्षाचे पैसे एकदम भरणे: लवकरच" instead of a button. Monthly payments are unchanged.

## What the owner sees

- **Pricing page** (`/pricing`) and **Billing** (`/dashboard/billing#plans`): a switch **"दर महिना | दर वर्षी"**.
- In the yearly view, each paid plan shows:
  - the price per year;
  - **"12 महिने, 10 महिन्यांच्या किमतीत"**;
  - **"वर्षाला ₹398 वाचतात"**;
  - **"AI पोस्ट आणि बाकी मर्यादा दर महिन्याला मिळत राहतात."**
- The button **"Starter वर्षासाठी घ्या"**, with one line under it:
  - for a new paid plan: "दर वर्षी त्याच तारखेला ₹1,990 कापले जातात…";
  - when switching from monthly: "वर्षाचा प्लॅन पैसे भरताच सुरू होतो, आणि तेव्हाच महिन्याचा प्लॅन थांबतो."
- On a yearly plan, "सध्याचा प्लॅन" shows "₹1,990 / वर्ष".
- The pricing page title is now **"सोपे प्लॅन"** (it said "सोपे मासिक प्लॅन").

## How it works

- **Database** (migration `20261216180348_yearly_plans.sql`, applied to production 2026-12-16):
  - `billing_plans.yearly_price_paise` (null = no yearly price; check > 0) with the prices above.
  - `business_subscriptions.billing_interval` (`monthly` | `yearly`, default `monthly`, database check = `BILLING_INTERVALS`).
  - `billing_apply_subscription_event()` (still security definer, still called only by the signed `billing_process_webhook()`) reads the interval only from the subscription's notes (`billing_interval`), sets it only when the row is created and never changes it later, and checks a captured payment against the yearly price for a yearly row ("amount differs from plan price" note otherwise, as before).
  - Existing subscriptions stay `monthly`.
- **Razorpay** (`services/billing/providers/razorpay.ts`): yearly plans come from `RAZORPAY_PLAN_STARTER_YEARLY`, `RAZORPAY_PLAN_GROWTH_YEARLY`, `RAZORPAY_PLAN_PREMIUM_YEARLY`.
  - Before a checkout the provider fetches the plan and checks period `yearly`, interval 1, amount = the database's yearly price, and currency.
  - Subscriptions run 10 yearly cycles (`SUBSCRIPTION_TOTAL_COUNTS`); the owner can cancel any time.
  - The notes carry `billing_interval`.
- **Checkout** (`startCheckout(planSlug, interval)`): the price comes from the database. It refuses:
  - when the provider has no yearly plan (`billing.error.yearlyUnavailable`);
  - when a paid yearly plan is still on (`billing.error.yearlyActive`).

  `yearlyPlanSlugs()` decides which yearly buttons show.
- **Mock provider:** yearly subscription ids are `mock_sub_<plan>-yearly_<hex>`; a mock yearly payment is the yearly price, and the period is 12 months.
- **Shared code:** `lib/billing/yearly.ts` (`yearlyOffer()`: price, saving, months paid) and `components/billing/interval-switch.tsx`.

Payment and subscription state still change only in `billing_process_webhook()`. Nothing is written from the browser.

## Checks (2026-12-16)

- lint, typecheck and build pass. Unit tests 1040/1040. The new `tests/unit/competitor-stage-35.test.ts` covers the migration, `yearlyOffer`, the Razorpay yearly checks, the mock ids, the words and the policy pages. `config-sync` covers the interval list.
- pgTAP on production, rolled back:

  | Test | Result |
  |---|---|
  | `yearly_plans` (new) | 22/22 |
  | `billing` | 36/36 |
  | `table_grants` | core 4/4 |

  `yearly_plans` covers the prices, the webhook interval from notes, the amount check, an unknown interval treated as monthly, the interval never changing, RLS, and owners not being able to write.
- Security advisors: no new warning. The replaced function is still revoked from `anon` and `authenticated`.
- e2e on a local Pro server (production database, test users only, mock payments):

  | Suite | Result |
  |---|---|
  | stage 35, pricing and billing yearly | 3/3, including a temporary yearly subscription for test owner A, removed with the test shop |
  | stage 1 (trial) | 3/3 |
  | stage E payments | 2/2 |

  `billing.spec.ts` stays skipped: production Vault has no mock webhook key, by rule.
- Phone, 360 px, Marathi: no sideways scrolling.
- Test data cleaned up: 0 test shops, 0 test subscriptions (SQL).

## What the owner must do before yearly payments open

1. In Razorpay (live), create three plans with **period "yearly", interval 1**:
   - Starter ₹1,990;
   - Growth ₹4,990;
   - Premium ₹9,990.
2. Put their plan ids (`plan_…`) into Vercel as `RAZORPAY_PLAN_STARTER_YEARLY`, `RAZORPAY_PLAN_GROWTH_YEARLY` and `RAZORPAY_PLAN_PREMIUM_YEARLY`, then redeploy. Or send the ids, and they can be added.

A plan id is not a secret. The app checks each plan's period, interval and amount against the database before any checkout. A wrong plan is refused, and the yearly button keeps saying "लवकरच".

Words: [COMPETITOR_FEATURES_STAGE_35_MARATHI.md](COMPETITOR_FEATURES_STAGE_35_MARATHI.md) (17 new, 2 changed).
