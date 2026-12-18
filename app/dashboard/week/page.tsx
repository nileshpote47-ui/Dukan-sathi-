import { BellRing, Sparkles, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { SectionTabs } from '@/components/ui/section-tabs'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getMyPushEndpoints } from '@/lib/data/push'
import { getLastWeekSummary } from '@/lib/data/week-summary'
import { getTranslator } from '@/lib/i18n'
import { isQuietWeek, summaryLines } from '@/lib/reminders/weekly-summary'
import { cn } from '@/lib/utils/cn'
import { formatDayKey, intlLocale } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: "Last week's summary" }

/**
 * "मागच्या आठवड्याचा हिशोब" (competitor features stage 18; Lite and Pro): last week's real numbers of the owner's own
 * shop — website visitors (only with a website), new posts made in the app, posts published through the app (only
 * when some were) and new customers — the same numbers as the Monday notification, which opens this page.
 */
export default async function WeekPage() {
  const [{ profile }, summary, phones] = await Promise.all([requireOnboardedBusiness(), getLastWeekSummary(), getMyPushEndpoints()])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const num = new Intl.NumberFormat(locale)
  const range = summary ? t('week.range', { from: formatDayKey(summary.firstDay, locale), to: formatDayKey(summary.lastDay, locale) }) : ''

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader
        t={t}
        title={t('week.title')}
        help={range}
        backHref="/dashboard/analytics"
        backLabel={t('nav.analytics')}
      />
      {/* Feature cleanup stage 3: a tab of "माझा हिशोब". */}
      <SectionTabs label={t('nav.analytics')} current="/dashboard/week" tabs={[{ href: '/dashboard/analytics', label: t('hishob.tab.numbers') }, { href: '/dashboard/week', label: t('hishob.tab.week') }]} />
      {!summary ? (
        <p role="status" className="rounded-2xl border border-border bg-card p-4">
          {t('errors.pageBody')}
        </p>
      ) : (
        <section aria-labelledby="week-numbers" data-testid="week-summary" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          {/* The dates are already under the title; the heading names the numbers for screen readers. */}
          <h2 id="week-numbers" className="sr-only">
            {range}
          </h2>
          <dl className="grid grid-cols-2 gap-2">
            {summaryLines(summary).map((line) => (
              <div key={line.key} data-testid={`week-${line.key}`} className="flex flex-col items-center gap-0.5 rounded-xl bg-muted/60 px-2 py-3 text-center">
                <dt className="text-sm leading-tight text-muted-foreground">{t(line.labelKey)}</dt>
                <dd className="font-display text-3xl font-bold tabular-nums">{num.format(line.value)}</dd>
              </div>
            ))}
          </dl>
          {isQuietWeek(summary) && <p className="rounded-xl bg-accent-soft p-3 font-medium">{t('week.quiet')}</p>}
          <p className="text-xs text-muted-foreground">{t('week.how')}</p>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/dashboard" className={cn(buttonVariants({ variant: 'secondary' }), 'rounded-xl')}>
              <Sparkles aria-hidden className="size-4" />
              {t('week.todayPost')}
            </Link>
            <Link href="/dashboard/customers" className={cn(buttonVariants({ variant: 'secondary' }), 'rounded-xl')}>
              <Users aria-hidden className="size-4" />
              {t('week.addCustomers')}
            </Link>
          </div>
        </section>
      )}
      {(!profile?.weekly_summary || phones.length === 0) && (
        <Link
          href="/dashboard/settings#weekly-summary"
          data-testid="week-get-on-phone"
          className="flex min-h-11 items-center gap-2 rounded-2xl border border-border bg-card p-4 font-semibold text-primary hover:underline"
        >
          <BellRing aria-hidden className="size-5 shrink-0" />
          {t('week.getOnPhone')}
        </Link>
      )}
    </div>
  )
}
