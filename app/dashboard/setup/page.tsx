import { ArrowRight, Sparkles, Store } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/layout/page-header'
import { OrderWatcher } from '@/components/billing/order-watcher'
import { AutomaticPay, SetupChoice } from '@/components/setup/setup-choice'
import { SetupCount, SetupFinish, SetupNext, StepList } from '@/components/setup/setup-journey'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { countOfferings } from '@/lib/data/offerings'
import { listSocialAccounts } from '@/lib/data/publishing'
import { getSetupState } from '@/lib/data/setup'
import { getSetupOffer } from '@/lib/data/setup-offer'
import { getTranslator } from '@/lib/i18n'
import { profileProgress } from '@/lib/profile/progress'
import { cn } from '@/lib/utils/cn'
import { intlLocale } from '@/lib/utils/datetime'
import { formatPrice } from '@/lib/billing/format'

export const metadata: Metadata = { title: 'Digital setup' }

/**
 * "माझा डिजिटल सेटअप" (Phase 10, Stage D; master prompt 7 C–E): first the honest choice of how to set up, then the
 * steps with their true statuses and the next one on top, then "सगळं तयार!". Open in Lite and Pro.
 */
export default async function SetupPage({ searchParams }: PageProps<'/dashboard/setup'>) {
  const [{ business, profile }, state, offeringsCount, offer, { paid }] = await Promise.all([
    requireOnboardedBusiness(),
    getSetupState(),
    countOfferings(),
    getSetupOffer(),
    searchParams,
  ])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  if (!state) return null
  const { summary } = state
  const profileNext = profileProgress({ business, offeringsCount }).next
  // Back from the Automatic setup payment (Stage E): wait for the provider's webhook to set the Automatic path.
  const watcher =
    paid === 'lite-setup' ? (
      <OrderWatcher done={summary.path === 'AUTOMATIC'} waiting={t('setup.paid.activating')} finished={t('setup.paid.done')} slow={t('billing.order.activationSlow')} />
    ) : null

  if (!summary.path || (watcher && summary.path !== 'AUTOMATIC')) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title={t('setup.choice.title')} description={t('setup.choice.help')} />
        {watcher ?? <SetupChoice t={t} locale={locale} offer={offer} />}
      </div>
    )
  }

  const accounts = summary.complete ? await listSocialAccounts() : []
  const accountNames = accounts
    .filter((a) => a.status === 'CONNECTED' && (a.channel === 'FACEBOOK' || a.channel === 'INSTAGRAM'))
    .map((a) => ({ channel: a.channel, name: a.external_account_name ?? '' }))

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('setup.title')} description={t(summary.path === 'AUTOMATIC' ? 'setup.path.automatic' : 'setup.path.manual')} />
      {watcher}

      {summary.complete ? (
        <SetupFinish state={state} accountNames={accountNames} freeMonth={summary.path === 'AUTOMATIC' && offer.freeMonthAvailable} trialPlanName={offer.trialPlanName} t={t} />
      ) : (
        <>
          <SetupCount summary={summary} t={t} />
          {(
            <section aria-labelledby="next-title" className="overflow-hidden rounded-3xl border-2 border-primary/30 bg-card shadow-card">
              <h2 id="next-title" className="bg-brand px-4 py-3 font-display text-lg font-bold text-brand-foreground">
                {t('liteHome.next.title')}
              </h2>
              <div className="p-4">
                {summary.next ? (
                  <SetupNext next={summary.next} t={t} />
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                        <Store className="size-6" />
                      </span>
                      <p className="min-w-0 flex-1 font-display text-lg leading-snug font-bold">{t('setup.profileFirst')}</p>
                    </div>
                    <Link href={profileNext ? `/profile/${profileNext}` : '/profile'} className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
                      {t('liteHome.profile.start')}
                      <ArrowRight aria-hidden className="size-5" />
                    </Link>
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}

      <section aria-labelledby="steps-title" className="flex flex-col gap-3">
        <h2 id="steps-title" className="font-display text-lg font-bold">
          {t('setup.allSteps')}
        </h2>
        <StepList summary={summary} t={t} />
      </section>

      {/* Manual can move to Automatic any time by paying the Automatic setup fee (Stage E); hidden while a payment is being confirmed. */}
      {summary.path === 'MANUAL' && offer.canBuyLite && offer.lite && !watcher && (
        <section id="automatic" aria-labelledby="switch-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-start gap-3">
            <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
              <Sparkles className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="switch-title" className="font-display text-lg leading-snug font-bold">
                {t('setup.switch.title')}
              </h2>
              <p className="mt-1 text-base text-muted-foreground">
                {t('setup.switch.body', { fee: formatPrice(offer.lite.price_paise, offer.lite.currency, locale) })}
              </p>
            </div>
          </div>
          {offer.paidPlanName ? (
            <p className="text-sm text-muted-foreground">{t('setup.choice.auto.freeMonthPaid', { plan: offer.paidPlanName })}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{t('setup.choice.auto.get5')}</p>
          )}
          <AutomaticPay offer={offer} t={t} locale={locale} />
        </section>
      )}
    </div>
  )
}
