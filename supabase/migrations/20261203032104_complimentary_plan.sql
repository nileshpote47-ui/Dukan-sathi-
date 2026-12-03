-- Owner's decision (2026-12-02): the app owner's own shop keeps Premium free of charge. A complimentary
-- subscription is a plain row with provider 'complimentary': no payment provider, no webhooks, nothing to cancel.
-- Only an operator adds one (SQL editor / migration); owners cannot insert subscriptions (no insert policy).
alter table public.business_subscriptions drop constraint business_subscriptions_provider_check;
alter table public.business_subscriptions add constraint business_subscriptions_provider_check
  check (provider in ('razorpay', 'mock', 'complimentary'));
