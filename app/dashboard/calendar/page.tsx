import { CalendarClock, CalendarPlus, CalendarX2, ChevronDown, ChevronLeft, ChevronRight, Clock, Plus, Sparkles } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { SlotsEditor } from '@/components/calendar/slots-editor'
import { LocalEventCalendarCard } from '@/components/customers/local-event-calendar-card'
import { CalendarItem, CalendarPostItem } from '@/components/content/calendar-item'
import { ContentStatusBadge, ContentTypeBadge } from '@/components/content/content-badges'
import { PageHeader } from '@/components/layout/page-header'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { addDays, formatSlotTime, isTaken, mondayOf, slotOccurrences } from '@/lib/calendar/slots'
import { PUBLISHING_LIMITS } from '@/lib/config/publishing'
import { listPostingSlots } from '@/lib/data/posting-slots'
import { getPublishableContent, getScheduledBetween, getUpcomingScheduled, type ContentSummary } from '@/lib/data/content'
import { listPostsBetween, listUpcomingPosts, type CalendarPost } from '@/lib/data/publishing'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import {
  addMonths,
  intlLocale,
  istInputToIso,
  istDateKey,
  monthGrid,
  monthRangeIso,
  parseYearMonth,
  yearMonthKey,
  type YearMonth,
} from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Calendar' }

// A tapped day jumps to its panel (#day), which on a phone is below the month or week.
const href = (ym: YearMonth, day?: string) => `/dashboard/calendar?month=${yearMonthKey(ym)}${day ? `&day=${day}#day` : ''}`
const weekHref = (week: string, day?: string, at?: string) =>
  `/dashboard/calendar?week=${week}${day ? `&day=${day}${at ? `&at=${at}` : ''}#day` : ''}`
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/**
 * Calendar (dashboard redesign 2026-12-06): a week view (default) with the owner's weekly posting times
 * shown as free or taken, and the month view. Built from links (no calendar library). Content is shown by its
 * planned date (scheduled_for) and channel posts by their posting time, both in India time.
 */
export default async function CalendarPage({ searchParams }: PageProps<'/dashboard/calendar'>) {
  const [{ profile }, params] = await Promise.all([requireOnboardedBusiness(), searchParams])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)

  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
  const now = new Date()
  const today = istDateKey(now)
  const rawWeek = first(params.week)
  // Month links (?month=) open the month view; everything else opens the week view.
  const view: 'week' | 'month' = first(params.view) === 'month' || (first(params.month) && !rawWeek) ? 'month' : 'week'
  const ym = parseYearMonth(first(params.month) ?? (rawWeek && DAY_KEY.test(rawWeek) ? rawWeek.slice(0, 7) : undefined))
  const weekStart = mondayOf(rawWeek && DAY_KEY.test(rawWeek) && istInputToIso(`${rawWeek}T00:00`) ? rawWeek : today)
  const weekEnd = addDays(weekStart, 7)
  const rawDay = first(params.day)
  const inView = (day: string) => (view === 'week' ? day >= weekStart && day < weekEnd : day.startsWith(yearMonthKey(ym)))
  const selectedDay = rawDay && DAY_KEY.test(rawDay) && inView(rawDay) ? rawDay : undefined
  const rawAt = first(params.at)
  const at = rawAt && TIME.test(rawAt) ? rawAt : undefined

  const range = view === 'week' ? { start: istInputToIso(`${weekStart}T00:00`)!, end: istInputToIso(`${weekEnd}T00:00`)! } : monthRangeIso(ym)
  const nowIso = now.toISOString()
  // Posting is only possible today or later.
  const canSchedule = Boolean(selectedDay && selectedDay >= today)
  const [monthItems, monthPosts, upcomingItems, upcomingPosts, ready, slots] = await Promise.all([
    getScheduledBetween(range.start, range.end),
    listPostsBetween(range.start, range.end),
    getUpcomingScheduled(nowIso, 10),
    listUpcomingPosts(nowIso, 10),
    canSchedule ? getPublishableContent(20) : Promise.resolve([]),
    listPostingSlots(),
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

  // Week view: each day with its posts and the owner's weekly posting times (free or taken).
  const busy = monthEntries.map((entry) => entry.at)
  const earliest = now.getTime() + PUBLISHING_LIMITS.minLeadMinutes * 60_000
  const weekSlots = slotOccurrences(slots, weekStart, 7)
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const weekLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).formatRange(
    new Date(`${weekStart}T00:00:00Z`),
    new Date(`${addDays(weekStart, 6)}T00:00:00Z`),
  )
  const thisWeek = mondayOf(today)
  const scheduleHref = (id: string) =>
    `/dashboard/content/${id}/publish?date=${selectedDay}${at ? `&time=${at}` : ''}${view === 'week' ? '&view=week' : ''}`

  return (
    <>
      <PageHeader title={t('calendar.title')} description={t('calendar.subtitle')} />
      <nav aria-label={t('calendar.view')} className="mb-4 inline-flex rounded-2xl bg-muted p-1">
        {(['week', 'month'] as const).map((v) => (
          <Link
            key={v}
            href={v === 'week' ? weekHref(view === 'month' && ym.year * 100 + ym.month !== Number(today.slice(0, 7).replace('-', '')) ? mondayOf(`${yearMonthKey(ym)}-01`) : thisWeek) : href(view === 'week' ? parseYearMonth(weekStart.slice(0, 7)) : ym)}
            aria-current={view === v ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 min-w-24 items-center justify-center rounded-xl px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-ring',
              view === v ? 'bg-card text-foreground shadow-card' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t(v === 'week' ? 'calendar.week' : 'calendar.month')}
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-4">
        {view === 'week' ? (
          <Card className="p-3 sm:p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <Link
                href={weekHref(addDays(weekStart, -7))}
                aria-label={t('calendar.prevWeek')}
                className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <ChevronLeft aria-hidden className="size-5" />
              </Link>
              <div className="text-center">
                <h2 className="text-lg font-semibold" aria-live="polite">
                  {weekLabel}
                </h2>
                {weekStart !== thisWeek && (
                  <Link href={weekHref(thisWeek)} className="text-sm font-medium text-primary hover:underline">
                    {t('calendar.thisWeek')}
                  </Link>
                )}
              </div>
              <Link
                href={weekHref(addDays(weekStart, 7))}
                aria-label={t('calendar.nextWeek')}
                className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <ChevronRight aria-hidden className="size-5" />
              </Link>
            </div>
            <ol className="flex flex-col divide-y divide-border" aria-label={t('calendar.weekOf', { week: weekLabel })}>
              {weekDays.map((dayKey) => {
                const entries = byDay.get(dayKey) ?? []
                const daySlots = weekSlots.filter((o) => o.dayKey === dayKey)
                const isToday = dayKey === today
                const past = dayKey < today
                const date = new Date(`${dayKey}T00:00:00Z`)
                return (
                  <li key={dayKey} className="flex gap-3 py-3">
                    <Link
                      href={weekHref(weekStart, dayKey)}
                      aria-label={dayLabel(dayKey) + (isToday ? `, ${t('calendar.today')}` : '')}
                      aria-current={dayKey === selectedDay ? 'date' : undefined}
                      className={cn(
                        'flex w-14 shrink-0 flex-col items-center justify-center self-start rounded-2xl py-2 transition focus-visible:outline-2 focus-visible:outline-ring',
                        dayKey === selectedDay ? 'bg-primary gradient-primary text-primary-foreground shadow-primary' : isToday ? 'bg-primary-soft text-primary ring-2 ring-primary ring-inset' : cn('hover:bg-muted', past && 'text-muted-foreground'),
                      )}
                    >
                      <span className="text-xs font-medium">{new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(date)}</span>
                      <span className="font-display text-xl font-bold">{date.getUTCDate()}</span>
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      {entries.length > 0 && <ul className="flex flex-col gap-2">{entries.map((entry) => renderEntry(entry, false))}</ul>}
                      {daySlots.length > 0 && (
                        <ul className="flex flex-wrap gap-2" aria-label={t('slots.title')}>
                          {daySlots.map((slot) => {
                            const label = formatSlotTime(slot.input.slice(11), locale)
                            const taken = isTaken(slot.iso, busy)
                            const open = !taken && Date.parse(slot.iso) >= earliest
                            return (
                              <li key={slot.input}>
                                {open ? (
                                  <Link
                                    href={weekHref(weekStart, dayKey, slot.input.slice(11))}
                                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-primary/60 px-3 text-sm font-semibold text-primary transition hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-ring"
                                  >
                                    <Plus aria-hidden className="size-4" />
                                    {label} · {t('slots.free')}
                                  </Link>
                                ) : (
                                  <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-muted px-3 text-sm text-muted-foreground">
                                    <Clock aria-hidden className="size-4" />
                                    {label} · {t(taken ? 'slots.taken' : 'slots.passed')}
                                  </span>
                                )}
                              </li>
                            )
                          })}
                        </ul>
                      )}
                      {entries.length === 0 && daySlots.length === 0 && <p className="pt-3 text-sm text-muted-foreground">{t('calendar.nothing')}</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </Card>
        ) : (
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
        )}

          {/* Feature cleanup stage 4: the weekly posting times fold away once set, so the calendar comes first. */}
          <details data-testid="slots-fold" open={slots.length === 0} className="group rounded-2xl border border-border bg-card p-4 shadow-card">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
              <CalendarClock aria-hidden className="size-5 text-primary" />
              <span id="slots-title" className="flex-1">
                {t('slots.title')}
              </span>
              <ChevronDown aria-hidden className="size-5 transition group-open:rotate-180" />
            </summary>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">{t('slots.subtitle')}</p>
            <SlotsEditor slots={slots} locale={locale} />
          </details>
        </div>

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
                <details className="group mt-4 rounded-xl border border-dashed border-primary/50 p-3" open={selectedItems.length === 0 || Boolean(at)}>
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold text-primary [&::-webkit-details-marker]:hidden">
                    <CalendarPlus aria-hidden className="size-5" />
                    {t('calendar.scheduleOnDay')}
                  </summary>
                  {ready.length === 0 ? (
                    <div className="mt-2 flex flex-col items-start gap-3">
                      <p className="text-sm text-muted-foreground">{t('calendar.noReadyPosts')}</p>
                      <Link href="/dashboard/create" className={buttonVariants({ size: 'sm' })}>
                        <Sparkles aria-hidden className="size-4" />
                        {t('calendar.makeOne')}
                      </Link>
                    </div>
                  ) : (
                    <>
                      <p className="mt-1 text-sm text-muted-foreground">{t('calendar.pickPost')}</p>
                      {at && <p className="mt-2 text-sm font-semibold text-primary">{t('slots.postAt', { time: formatSlotTime(at, locale) })}</p>}
                      <ul className="mt-3 flex flex-col gap-2" aria-label={t('calendar.readyPosts')}>
                        {ready.map((item) => (
                          <li key={item.id}>
                            <Link
                              href={scheduleHref(item.id)}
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

      {/* Feature cleanup stage 3: the shop's own local festivals (जत्रा, उत्सव) live in the calendar. */}
      <LocalEventCalendarCard t={t} locale={locale} />
    </>
  )
}
