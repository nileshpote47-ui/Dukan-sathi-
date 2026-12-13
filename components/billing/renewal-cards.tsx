import 'server-only'
import { ArrowRight, CalendarClock, Gift, Globe, Hourglass } from 'lucide-react'
import Link from 'next/link'
import { formatPrice } from '@/lib/billing/format'
import type { Renewals } from '@/lib/data/renewals'
import type { Translate } from '@/lib/i18n'
import { reminderText, reminderTitle } from '@/lib/reminders/messages'
import { cn } from '@/lib/utils/cn'

function Card({ href, urgent, icon: Icon, title, body, action }: { href: string; urgent: boolean; icon: typeof Globe; title: string; body: string; action: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'flex items-start gap-3 rounded-2xl border-2 px-4 py-3 transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring',
        urgent ? 'border-destructive/40 bg-destructive-soft' : 'border-accent/50 bg-accent-soft',
      )}
    >
      <Icon aria-hidden className={cn('mt-0.5 size-6 shrink-0', urgent ? 'text-destructive' : 'text-accent-ink')} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-display text-base leading-snug font-bold">{title}</span>
        <span className="text-sm">{body}</span>
        <span className="mt-1 inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-primary">
          {action}
          <ArrowRight aria-hidden className="size-4" />
        </span>
      </span>
    </Link>
  )
}

/**
 * Home cards for the website's paid year, the free Starter month (Stage E) and a free trial ending (competitor
 * features stage 7). Renders nothing when nothing is due. Same words as the reminder emails and notifications.
 */
export function RenewalCards({ renewals, t, locale }: { renewals: Renewals; t: Translate; locale: string }) {
  const { website, freeMonth, trial } = renewals
  if (!website && !freeMonth && !trial) return null
  const websitePrice = renewals.websitePricePaise !== null ? formatPrice(renewals.websitePricePaise, renewals.currency, locale) : ''
  const starterPrice = renewals.starterPricePaise !== null ? formatPrice(renewals.starterPricePaise, renewals.currency, locale) : ''
  const trialText = trial ? reminderText(t, 'trial', trial.reminder, '') : null
  return (
    <div className="flex flex-col gap-3">
      {website?.kind === 'closed' && (
        <Card href="/dashboard/setup/website" urgent icon={Globe} title={t('reminder.website.closedTitle')} body={t('reminder.website.closedBody', { price: websitePrice })} action={t('reminder.website.action')} />
      )}
      {website?.kind === 'due' && (
        <Card
          href="/dashboard/setup/website"
          urgent={website.reminder.urgent}
          icon={CalendarClock}
          title={reminderTitle(t, 'website', website.reminder.daysLeft)}
          body={t('reminder.website.body', { price: websitePrice })}
          action={t('reminder.website.action')}
        />
      )}
      {freeMonth && (
        <Card
          href="/dashboard/billing"
          urgent={freeMonth.reminder.urgent}
          icon={Gift}
          title={reminderTitle(t, 'free_month', freeMonth.reminder.daysLeft)}
          body={t('reminder.freeMonth.body', { price: starterPrice })}
          action={t('reminder.freeMonth.action')}
        />
      )}
      {trial && trialText && (
        <Card href={trialText.path} urgent={trial.reminder.urgent} icon={Hourglass} title={trialText.title} body={trialText.body} action={trialText.action} />
      )}
    </div>
  )
}
