import { CalendarPlus, CalendarX2, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { CalendarItem, CalendarPostItem } from '@/components/content/calendar-item'
import { ContentStatusBadge, ContentTypeBadge } from '@/components/content/content-badges'
import { PageHeader } from '@/components/layout/page-header'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getPublishableContent, getScheduledBetween, getUpcomingScheduled, type ContentSummary } from '@/lib/data/content'
import { listPostsBetween, listUpcomingPosts, type CalendarPost } from '@/lib/data/publishing'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import {
  addMonths,
  intlLocale,
  istDateKey,
  monthGrid,
  monthRangeIso,
  parseYearMonth,
  yearMonthKey,
  type YearMonth,
} from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Calendar' }

// A tapped day jumps to its panel (#day), which on a phone is below the month.
const href = (ym: YearMonth, day?: string) => `/dashboard/calendar?month=${yearMonthKey(ym)}${day ? `&day=${day}#day` : ''}`

/**
 * Simple month calendar built from links (no client JavaScript, no calendar library).
 * Shows content by its planned date (scheduled_for) and channel posts by their posting time,
 * both in India time.
 */
export default async function CalendarPage({ searchParams }: PageProps<'/dashboard/calendar'>) {
  const [{ profile }, params] = await Promise.all([requireOnboardedBusiness(), searchParams])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)

  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
  const ym = parseYearMonth(first(params.month))
  const today = istDateKey(new Date())
  const rawDay = first(params.day)
  const selectedDay = rawDay && /^\d{4}-\d{2}-\d{2}$/.test(rawDay) && rawDay.startsWith(yearMonthKey(ym)) ? rawDay : undefined

  const range = monthRangeIso(ym)
  const nowIso = new Date().toISOString()
  // Posting is only possible today or later.
  const canSchedule = Boolean(selectedDay && selectedDay >= today)
  const [monthItems, monthPosts, upcomingItems, upcomingPosts, ready] = await Promise.all([
    getScheduledBetween(range.start, range.end),
    listPostsBetween(range.start, range.end),
    getUpcomingScheduled(nowIso, 10),
    listUpcomingPosts(nowIso, 10),
    canSchedule ? getPublishableContent(20) : Promise.resolve([]),
  ])

  // Content plans and channel posts share one timeline (sorted by time).
  type Entry = { kind: 'content'; at: string; item: ContentSummary } | { kind: 'post'; at: string; post: CalendarPost }
  const byTime = (a: Entry, b: Entry) => a.at.localeCompare(b.at)
  const monthEntries: Entry[] = [
    ...monthItems.flatMap((item) => (item.scheduled_for ? [{ kind: 'content' as const, at: item.scheduled_for, item }] : [])),
    ...monthPosts.map((post) => ({ kind: 'post' as const, at: post.scheduled_for, post })),
  ].sort(byTime)
  const upcoming: Entry[] = [
    ...upcomingItems.flatMap((item) => (item.scheduled_for ? [{ kind: 'content' as const, at: item.scheduled_for, item }] : [])),
    ...upcomingPosts.map((post) => ({ kind: 'post' as const, at: post.scheduled_for, post })),
  ]
    .sort(byTime)
    .slice(0, 10)

  const byDay = new Map<string, Entry[]>()
  for (const entry of monthEntries) {
    const key = istDateKey(entry.at)
    byDay.set(key, [...(byDay.get(key) ?? []), entry])
  }
  const renderEntry = (entry: Entry, showDate: boolean) =>
    entry.kind === 'content' ? (
      <li key={`c-${entry.item.id}`}>
        <CalendarItem item={entry.item} t={t} locale={locale} showDate={showDate} />
      </li>
    ) : (
      <li key={`p-${entry.post.id}`}>
        <CalendarPostItem post={entry.post} t={t} locale={locale} showDate={showDate} />
      </li>
    )

  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(ym.year, ym.month - 1, 1)),
  )
  const dayLabel = (key: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${key}T00:00:00Z`))
  const selectedItems = selectedDay ? (byDay.get(selectedDay) ?? []) : []

  return (
    <>
      <PageHeader title={t('calendar.title')} description={t('calendar.subtitle')} />

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <Card className="p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <Link
              href={href(addMonths(ym, -1))}
              aria-label={t('calendar.prevMonth')}
              className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </Link>
            <h2 className="text-lg font-semibold" aria-live="polite">
              {monthLabel}
            </h2>
            <Link
              href={href(addMonths(ym, 1))}
              aria-label={t('calendar.nextMonth')}
              className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ChevronRight aria-hidden className="size-5" />
            </Link>
          </div>

          <table className="w-full table-fixed border-separate border-spacing-1">
            <caption className="sr-only">{monthLabel}</caption>
            <thead>
              <tr>
                {Array.from({ length: 7 }, (_, i) => (
                  <th key={i} scope="col" className="pb-1 text-xs font-medium text-muted-foreground">
                    {t(`calendar.weekday.${i}` as MessageKey)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthGrid(ym).map((week) => (
                <tr key={week[0].key}>
                  {week.map((day) => {
                    const count = byDay.get(day.key)?.length ?? 0
                    const selected = day.key === selectedDay
                    const isToday = day.key === today
                    const label = [dayLabel(day.key), count ? t('calendar.itemCount', { count }) : '', isToday ? t('calendar.today') : '']
                      .filter(Boolean)
                      .join(', ')
                    return (
                      <td key={day.key} className="p-0">
                        {day.inMonth ? (
                          <Link
                            href={href(ym, day.key)}
                            aria-label={label}
                            aria-current={selected ? 'date' : undefined}
                            className={cn(
                              'flex h-12 flex-col items-center justify-center rounded-xl text-sm transition focus-visible:outline-2 focus-visible:outline-ring sm:h-16',
                              selected ? 'bg-primary gradient-primary text-primary-foreground shadow-primary' : 'hover:bg-muted',
                              isToday && !selected && 'ring-2 ring-primary ring-inset',
                            )}
                          >
                            <span className={cn('font-medium', count > 0 && !selected && 'text-primary')}>{day.day}</span>
                            {count > 0 && (
                              <span
                                aria-hidden
                                className={cn(
                                  'mt-0.5 min-w-5 rounded-full px-1 text-[11px] leading-4 font-semibold',
                                  selected ? 'bg-primary-foreground text-primary' : 'bg-primary text-primary-foreground',
                                )}
                              >
                                {count}
                              </span>
                            )}
                          </Link>
                        ) : (
                          <span aria-hidden className="flex h-12 items-center justify-center text-sm text-muted-foreground/40 sm:h-16">
                            {day.day}
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-muted-foreground">{t('calendar.notice')}</p>
        </Card>

        <div className="flex flex-col gap-4">
          {selectedDay && (
            <Card id="day" className="scroll-mt-20">
              <CardTitle className="text-base">{t('calendar.itemsOn', { date: dayLabel(selectedDay) })}</CardTitle>
              {selectedItems.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">{t('calendar.nothingOnDay')}</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">{selectedItems.map((entry) => renderEntry(entry, false))}</ul>
              )}

              {canSchedule && (
                <details className="group mt-4 rounded-xl border border-dashed border-primary/50 p-3" open={selectedItems.length === 0}>
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold text-primary [&::-webkit-details-marker]:hidden">
                    <CalendarPlus aria-hidden className="size-5" />
                    {t('calendar.scheduleOnDay')}
                  </summary>
                  {ready.length === 0 ? (
                    <div className="mt-2 flex flex-col items-start gap-3">
                      <p className="text-sm text-muted-foreground">{t('calendar.noReadyPosts')}</p>
                      <Link href="/dashboard" className={buttonVariants({ size: 'sm' })}>
                        <Sparkles aria-hidden className="size-4" />
                        {t('calendar.makeOne')}
                      </Link>
                    </div>
                  ) : (
                    <>
                      <p className="mt-1 text-sm text-muted-foreground">{t('calendar.pickPost')}</p>
                      <ul className="mt-3 flex flex-col gap-2" aria-label={t('calendar.readyPosts')}>
                        {ready.map((item) => (
                          <li key={item.id}>
                            <Link
                              href={`/dashboard/content/${item.id}/publish?date=${selectedDay}`}
                              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring"
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block font-medium break-words">{item.title}</span>
                                <span className="mt-1 flex flex-wrap items-center gap-2">
                                  <ContentTypeBadge type={item.content_type} t={t} />
                                  <ContentStatusBadge status={item.status} t={t} />
                                </span>
                              </span>
                              <span className="shrink-0 text-sm font-semibold text-primary">{t('calendar.choose')}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-xs text-muted-foreground">{t('calendar.draftsHint')}</p>
                    </>
                  )}
                </details>
              )}
            </Card>
          )}

          <Card>
            <CardTitle className="text-base">{t('calendar.upcoming')}</CardTitle>
            {upcoming.length === 0 ? (
              <EmptyState icon={CalendarX2} title={t('calendar.emptyTitle')} body={t('calendar.emptyBody')} className="px-2 py-6" />
            ) : (
              <ul className="mt-3 flex flex-col gap-2">{upcoming.map((entry) => renderEntry(entry, true))}</ul>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
