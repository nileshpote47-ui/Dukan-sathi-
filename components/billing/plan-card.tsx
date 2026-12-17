import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { SeeAll } from '@/components/ui/see-all'
import { FEATURE_KEYS } from '@/lib/config/billing'
import type { Plan } from '@/lib/data/billing'
import { formatPrice } from '@/lib/billing/format'
import { yearlyOffer } from '@/lib/billing/yearly'
import { allowedChannels } from '@/lib/billing/channels'
import { isBusinessProfileApproved } from '@/services/publishing/env'
import { isImageGenerationConfigured } from '@/services/media/provider'
import type { MessageKey, Translate } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { cn } from '@/lib/utils/cn'

/** One plan: name, price per month (or per year), monthly limits (from the database), and an action. */
/**
 * The plan's one-line description in the page's language. The database holds the English text; a Marathi/Hindi
 * translation keyed by the plan's slug is used when one exists, otherwise the database text is shown.
 */
function planDescription(plan: Plan, t: Translate): string | null {
  const key = `billing.planDescription.${plan.slug}`
  if (!(key in en)) return plan.description
  const translated = t(key as MessageKey)
  return translated === en[key as MessageKey] ? plan.description : translated
}

/** Shown on a folded card (Billing, Stage F): the points most owners decide on. The rest open under "See all". */
const KEY_POINTS = new Set(['ai_text_generation', 'social_publishing', 'channels', 'autopilot'])

export function PlanCard({
  plan,
  t,
  current,
  action,
  fold,
  yearly,
}: {
  plan: Plan
  t: Translate
  current?: boolean
  action?: ReactNode
  fold?: boolean
  /** Show the yearly price (competitor features stage 35); plans without one keep their monthly price. */
  yearly?: boolean
}) {
  const offer = yearly ? yearlyOffer(plan) : null
  const gbpReady = isBusinessProfileApproved()
  // AI pictures are switched on per environment (MEDIA_PROVIDER); never sell them as ready when off.
  const picturesReady = isImageGenerationConfigured()
  const points: { id: string; text: string; strong?: boolean }[] = [
    ...FEATURE_KEYS.filter((key) => plan.entitlements[key] > 0).map((key) => ({
      id: key,
      text:
        t(`billing.entitlement.${key}` as MessageKey, { n: plan.entitlements[key] }) +
        (key === 'image_generation' && !picturesReady ? ` (${t('common.comingSoon')})` : ''),
    })),
    {
      id: 'channels',
      text: t('billing.channels', {
        channels: allowedChannels(plan)
          .map((c) => t(`publishing.channel.${c}` as MessageKey) + (c === 'GOOGLE_BUSINESS_PROFILE' && !gbpReady ? ` (${t('common.comingSoon')})` : ''))
          .join(', '),
      }),
    },
    ...(plan.max_connected_accounts != null ? [{ id: 'accounts', text: t('billing.connectedAccounts', { n: plan.max_connected_accounts }) }] : []),
    ...(plan.max_accounts_per_channel != null ? [{ id: 'perChannel', text: t('billing.accountsPerChannel', { n: plan.max_accounts_per_channel }) }] : []),
    { id: 'perPost', text: t('billing.accountsPerPost', { n: plan.max_accounts_per_post }) },
    ...(plan.autopilot_posts_per_week > 0 ? [{ id: 'autopilot', text: t('billing.autopilot', { n: plan.autopilot_posts_per_week }), strong: true }] : []),
  ]
  const shown = fold ? points.filter((point) => KEY_POINTS.has(point.id)) : points
  const rest = fold ? points.filter((point) => !KEY_POINTS.has(point.id)) : []
  const list = (items: typeof points) => (
    <ul className="flex flex-col gap-2 text-sm">
      {items.map((point) => (
        <li key={point.id} className={cn('flex items-start gap-2', point.strong && 'font-semibold')}>
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          {point.text}
        </li>
      ))}
    </ul>
  )
  return (
    <Card className={cn('flex flex-col gap-4', current && 'border-primary ring-2 ring-primary')} aria-label={plan.name}>
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold">{plan.name}</h3>
          {current && <span className="rounded-full bg-primary gradient-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{t('billing.currentPlan')}</span>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{planDescription(plan, t)}</p>
      </div>
      <div>
        <p className="text-3xl font-bold" data-testid="plan-price">
          {formatPrice(offer ? offer.yearlyPaise : plan.price_paise, plan.currency)}
          <span className="text-base font-medium text-muted-foreground"> / {t(offer ? 'billing.year' : 'billing.month')}</span>
        </p>
        {offer && (
          <div className="mt-2 flex flex-col gap-1 text-sm" data-testid="yearly-offer">
            {offer.paidMonths != null && <p className="font-semibold text-success">{t('billing.yearly.deal', { n: offer.paidMonths })}</p>}
            {offer.savingsPaise > 0 && <p>{t('billing.yearly.save', { amount: formatPrice(offer.savingsPaise, plan.currency) })}</p>}
            <p className="text-muted-foreground">{t('billing.yearly.monthlyCredits')}</p>
          </div>
        )}
        {plan.price_paise > 0 && !plan.is_price_final && <p className="mt-1 text-xs text-muted-foreground">{t('billing.placeholderPrice')}</p>}
        {/* The free trial belongs to the monthly view (a trial is never yearly). */}
        {plan.price_paise > 0 && plan.trial_days > 0 && !offer && (
          <p className="mt-2 inline-flex rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">{t('billing.trial.badge', { n: plan.trial_days })}</p>
        )}
      </div>
      <div className="flex flex-col gap-1">
        {list(shown)}
        {rest.length > 0 && (
          <SeeAll label={t('common.seeAll')}>
            <div className="pt-1">{list(rest)}</div>
          </SeeAll>
        )}
      </div>
      {action && <div className="mt-auto">{action}</div>}
    </Card>
  )
}
