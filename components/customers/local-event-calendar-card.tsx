import 'server-only'
import { ArrowRight, Flag } from 'lucide-react'
import Link from 'next/link'
import { LOCAL_EVENTS_PATH } from '@/lib/config/local-events'
import { eventsForOffer, eventWhen, upcomingEvents } from '@/lib/customers/local-events'
import { listLocalEvents } from '@/lib/data/local-events'
import type { Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { formatDayKey, istDateKey } from '@/lib/utils/datetime'

/** At most this many of the shop's own festivals are listed on the card. */
const SHOWN = 3

/**
 * "माझ्या गावचा सण" on the Calendar (feature cleanup stage 3, owner's choice 2026-12-17: the local fair offer moves from
 * the customers page into the festival calendar). Lists the shop's own coming fairs and festivals (competitor features
 * stage 32) and opens the page where they are noted and the offer is made; a festival whose offer can be made now is
 * highlighted. Nothing is suggested by the app.
 */
export async function LocalEventCalendarCard({ t, locale }: { t: Translate; locale: string }) {
  const events = await listLocalEvents()
  const today = istDateKey(new Date())
  const near = eventsForOffer(events, today)[0]
  const coming = upcomingEvents(events, today).slice(0, SHOWN)
  return (
    <section
      aria-labelledby="local-events-title"
      data-testid="calendar-local-events"
      className={cn('mt-6 flex flex-col gap-3 rounded-3xl border p-4 shadow-card', near ? 'border-accent/50 bg-accent-soft' : 'border-border bg-card')}
    >
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Flag className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="local-events-title" className="font-display text-lg leading-snug font-bold">
            {t('calendar.localEvents.title')}
          </h2>
          <p className={cn('text-sm break-words', near ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
            {near ? t('festOffer.home.when', { festival: near.name, when: eventWhen(near, t) }) : t('calendar.localEvents.help')}
          </p>
        </div>
      </div>
      {coming.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {coming.map((e) => (
            <li key={e.id} className="flex items-baseline justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2 text-sm">
              <span className="min-w-0 truncate font-semibold">{e.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {e.startsOn === e.endsOn ? formatDayKey(e.startsOn, locale) : t('jatra.days', { from: formatDayKey(e.startsOn, locale), to: formatDayKey(e.endsOn, locale) })}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t('calendar.localEvents.none')}</p>
      )}
      <Link
        href={near ? `${LOCAL_EVENTS_PATH}?e=${near.id}` : LOCAL_EVENTS_PATH}
        data-testid="calendar-jatra-link"
        className="inline-flex min-h-11 items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 font-semibold text-primary hover:border-primary/40"
      >
        {t('calendar.localEvents.open')}
        <ArrowRight aria-hidden className="size-5 shrink-0" />
      </Link>
    </section>
  )
}
