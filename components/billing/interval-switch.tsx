import Link from 'next/link'
import type { Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

/**
 * "Every month | Every year" above the plans (competitor features stage 35). Plain links, so it works without
 * JavaScript and the choice stays in the address (?yearly=1); the server renders the matching prices.
 */
export function IntervalSwitch({ yearly, monthlyHref, yearlyHref, t }: { yearly: boolean; monthlyHref: string; yearlyHref: string; t: Translate }) {
  const option = (active: boolean, href: string, label: string, testId: string) => (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? 'true' : undefined}
      data-testid={testId}
      className={cn(
        'flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        active ? 'bg-primary gradient-primary text-primary-foreground shadow-sm' : 'text-foreground hover:bg-muted',
      )}
    >
      {label}
    </Link>
  )
  return (
    <nav aria-label={t('billing.interval.label')} className="mb-4 flex w-full max-w-sm gap-1 rounded-full border bg-card p-1" data-testid="interval-switch">
      {option(!yearly, monthlyHref, t('billing.interval.monthly'), 'interval-monthly')}
      {option(yearly, yearlyHref, t('billing.interval.yearly'), 'interval-yearly')}
    </nav>
  )
}
