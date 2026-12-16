import type { Metadata } from 'next'
import { ActivationWatcher } from '@/components/billing/activation-watcher'
import { CancelSubscriptionButton } from '@/components/billing/cancel-subscription-button'
import { CheckoutButton } from '@/components/billing/checkout-button'
import { IntervalSwitch } from '@/components/billing/interval-switch'
import { PlanCard } from '@/components/billing/plan-card'
import { StartTrialButton } from '@/components/billing/start-trial-button'
import { UsageList } from '@/components/billing/usage-list'
import { PageHeader } from '@/components/layout/page-header'
import { Card, CardTitle } from '@/components/ui/card'
import { SeeAll } from '@/components/ui/see-all'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { isComplimentary, isFreeMonth, isPaidPlanSlug, isProductSlug, isTrial, isUnpaidSubscription, planRank } from '@/lib/config/billing'
import { trialDaysLeft } from '@/lib/billing/state'
import { formatPrice, nextPeriodStartIso } from '@/lib/billing/format'
import { getBillingOverview } from '@/lib/data/billing'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { formatDate, intlLocale } from '@/lib/utils/datetime'
import { isBillingConfigured, yearlyPlanSlugs } from '@/services/billing/provider'
import { proOnly } from '@/components/modes/pro-gate'

export const metadata: Metadata = { title: 'Billing' }

/** Payments shown before "See all" (Phase 10, Stage F: the newest three). */
const PAYMENTS_SHOWN = 3

const PAYMENT_STYLE: Record<string, string> = {
  CAPTURED: 'bg-success-soft text-success',
  FAILED: 'bg-destructive-soft text-destructive',
}

export default async function BillingPage({ searchParams }: PageProps<'/dashboard/billing'>) {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const [{ profile }, { activating, yearly: yearlyParam }] = await Promise.all([requireOnboardedBusiness(), searchParams])
  const overview = await getBillingOverview()
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const { current, currentPlan, state, plans, usage, payments, products, continuing, trialPlans } = overview
  const periodEnd = current?.current_period_end ? formatDate(current.current_period_end, locale) : ''
  const comp = isComplimentary(current)
  // The free Starter month (Stage E): no price or cancel button; the owner may keep Starter from its last day.
  const freeMonth = isFreeMonth(current)
  const unpaid = isUnpaidSubscription(current)
  const trial = isTrial(current)
  const paymentsOnline = isBillingConfigured()
  const expected = typeof activating === 'string' && isPaidPlanSlug(activating) ? plans.find((p) => p.slug === activating) : undefined
  // Yearly plans (competitor features stage 35): prices are plan data; the checkout needs a provider plan too.
  const hasYearly = plans.some((p) => p.yearly_price_paise != null)
  const yearly = hasYearly && yearlyParam === '1'
  const yearlyReady = yearlyPlanSlugs(plans)
  const paid = Boolean(current && !unpaid)
  const onYearly = paid && current!.billing_interval === 'yearly'
  const intervalKey = (slug: string, isYearly: boolean) => (isYearly ? `${slug}:yearly` : slug)
  const resetDate = usage[0]?.period_start ? formatDate(nextPeriodStartIso(usage[0].period_start), locale) : ''

  const paymentRow = (payment: (typeof payments)[number]) => {
    const plan = plans.find((p) => p.id === payment.plan_id)
    // One-time payments (Stage E) are named by their product: Automatic setup, Website — 1 year.
    const productSlug = products.find((p) => p.id === payment.product_id)?.slug
    const name = productSlug && isProductSlug(productSlug) ? t(`billing.product.${productSlug}`) : (plan?.name ?? '—')
    return (
      <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
        <div className="min-w-0">
          <p className="font-medium">
            {name} · {formatPrice(payment.amount_paise, payment.currency)}
          </p>
          <p className="text-sm text-muted-foreground">{formatDate(payment.paid_at ?? payment.created_at, locale)}</p>
          {/* The payment number only matters when writing to support; folded away so the list stays plain. */}
          <details className="text-sm text-muted-foreground">
            <summary className="flex min-h-11 cursor-pointer items-center">{t('billing.paymentDetails')}</summary>
            <p className="break-all">{t('billing.paymentId', { id: payment.provider_payment_id })}</p>
          </details>
          {payment.failure_reason && <p className="text-xs text-destructive">{payment.failure_reason}</p>}
        </div>
        <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', PAYMENT_STYLE[payment.status] ?? 'bg-muted')}>
          {t(`billing.payment.${payment.status}` as MessageKey)}
        </span>
      </li>
    )
  }

  return (
    <>
      <PageHeader title={t('billing.title')} description={t('billing.subtitle')} />

      {expected && (
        <div className="mb-4">
          <ActivationWatcher
            expectedPlan={intervalKey(expected.slug, yearlyParam === '1')}
            expectedName={expected.name}
            currentPlan={trial ? '' : intervalKey(currentPlan.slug, onYearly)}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle className="text-base">{t('billing.currentPlan')}</CardTitle>
          <p className="mt-2 text-2xl font-bold">{currentPlan.name}</p>
          <p className="mt-1 text-sm" aria-live="polite">
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', state === 'past_due' || state === 'expired' ? 'bg-destructive-soft text-destructive' : 'bg-muted')}>
              {t(`billing.state.${state}` as MessageKey)}
            </span>
          </p>
          {comp && <p className="mt-3 rounded-xl bg-success-soft p-3 text-sm">{t('billing.complimentary')}</p>}
          {trial && (
            <div className="mt-3 flex flex-col gap-1 rounded-xl bg-success-soft p-3 text-sm">
              <p className="font-semibold">{t('billing.trial.daysLeft', { n: trialDaysLeft(current?.current_period_end ?? null), date: periodEnd })}</p>
              <p>{t('billing.trial.noCharge')}</p>
            </div>
          )}
          {current && !unpaid && (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">{t('billing.period')}</dt>
              <dd>
                {current.current_period_start ? formatDate(current.current_period_start, locale) : '—'} – {periodEnd}
              </dd>
              <dt className="text-muted-foreground">{t('billing.price')}</dt>
              <dd data-testid="current-price">
                {onYearly && currentPlan.yearly_price_paise != null
                  ? `${formatPrice(currentPlan.yearly_price_paise, currentPlan.currency)} / ${t('billing.year')}`
                  : `${formatPrice(currentPlan.price_paise, currentPlan.currency)} / ${t('billing.month')}`}
              </dd>
            </dl>
          )}
          <p className="mt-3 text-sm text-muted-foreground">
            {state === 'renewing' && !comp && t('billing.renewsOn', { date: periodEnd })}
            {state === 'trial' && t('billing.trial.keepHint')}
            {state === 'trial_ended' && t('billing.trial.endedHint')}
            {state === 'cancel_at_period_end' && t('billing.endsOn', { date: periodEnd })}
            {state === 'past_due' && t('billing.pastDueHint', { date: periodEnd })}
            {state === 'expired' && t('billing.expiredHint')}
            {state === 'free' && t('billing.freeHint')}
            {state === 'activating' && t('billing.activating')}
            {state === 'free_month' && t('billing.freeMonthHint', { date: periodEnd })}
          </p>
          {freeMonth && continuing && (
            <p className="mt-3 rounded-xl bg-success-soft p-3 text-sm">
              {t('billing.freeMonthContinuing', { date: formatDate(continuing.current_period_start ?? current!.current_period_end!, locale) })}
            </p>
          )}
          {freeMonth && !continuing && paymentsOnline && (
            <div className="mt-4 flex flex-col gap-2">
              <CheckoutButton
                planSlug={currentPlan.slug}
                priceLabel={formatPrice(currentPlan.price_paise, currentPlan.currency)}
                label={t('billing.freeMonthContinue', { price: formatPrice(currentPlan.price_paise, currentPlan.currency) })}
              />
              <p className="text-sm text-muted-foreground">{t('billing.freeMonthContinueHint', { date: periodEnd })}</p>
              {currentPlan.yearly_price_paise != null && yearlyReady.includes(currentPlan.slug as (typeof yearlyReady)[number]) && (
                <>
                  <CheckoutButton
                    planSlug={currentPlan.slug}
                    interval="yearly"
                    variant="secondary"
                    priceLabel={formatPrice(currentPlan.yearly_price_paise, currentPlan.currency)}
                    label={t('billing.freeMonthContinueYearly', { plan: currentPlan.name, price: formatPrice(currentPlan.yearly_price_paise, currentPlan.currency) })}
                  />
                  <p className="text-sm text-muted-foreground">{t('billing.freeMonthContinueYearlyHint', { date: periodEnd })}</p>
                </>
              )}
            </div>
          )}
          {current && !unpaid && !current.cancel_at_period_end && current.status === 'ACTIVE' && (
            <div className="mt-4">
              <CancelSubscriptionButton until={periodEnd} />
            </div>
          )}
        </Card>

        <Card>
          <CardTitle className="text-base">{t('billing.usage')}</CardTitle>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">{t('billing.usageHint', { date: resetDate })}</p>
          <UsageList usage={usage} t={t} visible={3} />
        </Card>
      </div>

      <section className="mt-8" id="plans" aria-labelledby="plans-title">
        <h2 id="plans-title" className="mb-1 text-xl font-bold">{t('billing.plans')}</h2>
        <p className="mb-4 text-sm text-muted-foreground">{paymentsOnline ? t('billing.plansHint') : t('billing.paymentsUnavailable')}</p>
        {hasYearly && <IntervalSwitch yearly={yearly} monthlyHref="/dashboard/billing#plans" yearlyHref="/dashboard/billing?yearly=1#plans" t={t} />}
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => {
            const isCurrent = plan.id === currentPlan.id
            const higher = planRank(plan.slug) > planRank(currentPlan.slug)
            // During a free trial every paid plan can be bought (the trial is not a payment). A paid year is never cut short.
            const canBuy = paymentsOnline && isPaidPlanSlug(plan.slug) && !onYearly && (trial || higher)
            const price = formatPrice(plan.price_paise, plan.currency)
            const trialOffer = trialPlans.find((p) => p.id === plan.id)
            // Yearly: the same plan as a paid monthly one can move to a year too (it replaces the monthly plan).
            const yearlyPrice = plan.yearly_price_paise
            const canBuyYear = yearly && yearlyPrice != null && (canBuy || (paid && !onYearly && isCurrent && isPaidPlanSlug(plan.slug)))
            const yearReady = yearlyReady.includes(plan.slug as (typeof yearlyReady)[number])
            const yearlyAction = canBuyYear ? (
              yearReady ? (
                <div className="flex flex-col gap-2">
                  <CheckoutButton planSlug={plan.slug} interval="yearly" priceLabel={formatPrice(yearlyPrice!, plan.currency)} label={t('billing.yearly.choose', { plan: plan.name })} />
                  <p className="text-xs text-muted-foreground">
                    {paid ? t('billing.yearly.switchHint') : t('billing.yearly.renewHint', { price: formatPrice(yearlyPrice!, plan.currency) })}
                  </p>
                </div>
              ) : (
                <p className="rounded-xl bg-muted p-3 text-sm font-medium" data-testid="yearly-soon">{t('billing.yearly.soon')}</p>
              )
            ) : undefined
            return (
              <PlanCard
                key={plan.id}
                plan={plan}
                t={t}
                fold
                yearly={yearly}
                current={isCurrent}
                action={
                  yearlyAction ??
                  (onYearly && higher ? (
                    <p className="text-xs text-muted-foreground">{t('billing.yearly.activeHint', { date: periodEnd })}</p>
                  ) : canBuy && !yearly ? (
                    <div className="flex flex-col gap-2">
                      {trialOffer && <StartTrialButton planSlug={plan.slug} planName={plan.name} days={trialOffer.trial_days} priceLabel={price} />}
                      <CheckoutButton planSlug={plan.slug} priceLabel={price} label={t(current && !trial ? 'billing.upgradeTo' : 'billing.choosePlan', { plan: plan.name })} />
                    </div>
                  ) : !isCurrent && planRank(plan.slug) < planRank(currentPlan.slug) ? (
                    <p className="text-xs text-muted-foreground">{t('billing.downgradeHint')}</p>
                  ) : undefined)
                }
              />
            )
          })}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="payments-title">
        <h2 id="payments-title" className="mb-3 text-xl font-bold">{t('billing.paymentHistory')}</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('billing.noPayments')}</p>
        ) : (
          <>
            <ul className="flex flex-col divide-y rounded-2xl border bg-card">{payments.slice(0, PAYMENTS_SHOWN).map(paymentRow)}</ul>
            {payments.length > PAYMENTS_SHOWN && (
              <SeeAll label={t('common.seeAll')} className="mt-2">
                <ul className="flex flex-col divide-y rounded-2xl border bg-card">{payments.slice(PAYMENTS_SHOWN).map(paymentRow)}</ul>
              </SeeAll>
            )}
          </>
        )}
      </section>
    </>
  )
}
