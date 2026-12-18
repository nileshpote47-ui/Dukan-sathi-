import { ArrowLeft, ArrowRight, CalendarHeart, Flag } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { FestivalOfferMaker, type FestivalChoice } from '@/components/customers/festival-offer-maker'
import { LocalEventForm, LocalEventRemoveButton } from '@/components/customers/local-event-forms'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { FESTIVAL_OFFER_DAYS_BEFORE, FESTIVAL_OFFER_PATH } from '@/lib/config/customers'
import { LOCAL_EVENT_DAYS_MAX, LOCAL_EVENTS_MAX } from '@/lib/config/local-events'
import { daysBetween } from '@/lib/customers/festival-offer'
import { eventsForOffer, eventWhen, upcomingEvents, type LocalEvent } from '@/lib/customers/local-events'
import { isAway } from '@/lib/customers/visits'
import { listLocalEvents } from '@/lib/data/local-events'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator, type Translate } from '@/lib/i18n'
import { footerLine } from '@/lib/ready/facts'
import { formatDayKey, intlLocale, istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Local fair offer' }

/** "12 जाने." or "12 जाने. – 14 जाने.", in the owner's language. */
function eventDays(e: LocalEvent, t: Translate, locale: string): string {
  const from = formatDayKey(e.startsOn, locale)
  return e.startsOn === e.endsOn ? from : t('jatra.days', { from, to: formatDayKey(e.endsOn, locale) })
}

/**
 * "जत्रा / उत्सव ऑफर" (competitor features stage 32; owner's report feature 11, owner's choice 2026-12-16; Lite and
 * Pro, every plan). The shop's own local fairs and festivals (जत्रा, यात्रा, उत्सव, आठवडी बाजार …) that the national
 * festival calendar does not know: the owner notes the name in their own words and the days. From
 * FESTIVAL_OFFER_DAYS_BEFORE days before until the last day, the same offer maker as "सणाची ऑफर" (stage 5) makes the
 * picture with the owner's own offer line and the message for customers who still want messages (one wa.me link each,
 * stop line always added). The app never suggests fairs, dates or offers; nothing is sent by the app and no credit
 * is used. `?e=<id>` picks one of the events in the window.
 */
export default async function LocalEventsPage({ searchParams }: PageProps<'/dashboard/customers/jatra'>) {
  const [{ business, profile }, events, { e }] = await Promise.all([requireOnboardedBusiness(), listLocalEvents(), searchParams])
  const uiLanguage = profile?.preferred_language
  const t = getTranslator(uiLanguage)
  const locale = intlLocale(uiLanguage)
  const today = istDateKey(new Date())
  const upcoming = upcomingEvents(events, today)
  const near = eventsForOffer(events, today)

  let maker = null
  if (near.length > 0) {
    const [contacts, brand] = await Promise.all([listWhatsAppContacts(), getReadyBrand()])
    const language = pictureLanguage(business, profile)
    const pt = getTranslator(language)
    const choices: FestivalChoice[] = near.map((n) => ({ slug: n.id, label: n.name, when: eventWhen(n, t), wish: pt('jatra.wish', { event: n.name }) }))
    const picked = typeof e === 'string' && near.some((n) => n.id === e) ? e : near[0].id
    const customers = contacts
      .filter((c) => !c.opted_out_at)
      .map((c) => ({ id: c.id, name: c.name?.trim() || c.phone_e164, phone: c.phone_e164, group: c.customer_group, away: isAway(c.last_visit_on, today) }))
    maker = (
      <FestivalOfferMaker
        key={picked}
        festivals={choices}
        initial={picked}
        customers={customers}
        shopName={business.business_name}
        footerLine={footerLine(business, pt, language)}
        brand={brand}
        wishLine={pt('greet.festival.line')}
        optOutLine={pt('customers.send.optOutLine')}
        pickLabel={t('jatra.pick')}
        draftPrefix="ds-jatra-offer-"
        sentKey="ds-jatra-offer-sent"
        fileKind="jatra-offer"
      />
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        {/* Feature cleanup stage 3: opened from the Calendar ("माझ्या गावचा सण"). */}
        <Link href="/dashboard/calendar" className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t('nav.calendar')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('jatra.title')}</h1>
        <p className="text-muted-foreground">{t('jatra.help', { n: FESTIVAL_OFFER_DAYS_BEFORE })}</p>
      </header>

      {maker}

      <section aria-labelledby="jatra-list-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card" data-testid="jatra-list">
        <h2 id="jatra-list-title" className="font-display text-lg font-bold">
          {t('jatra.list.title', { n: upcoming.length })}
        </h2>
        {upcoming.length === 0 ? (
          <div className="flex items-start gap-3">
            <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Flag className="size-5" />
            </span>
            <p className="text-sm text-muted-foreground">{t('jatra.list.empty')}</p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {upcoming.map((event) => {
              const daysLeft = daysBetween(today, event.startsOn)
              const inWindow = daysLeft <= FESTIVAL_OFFER_DAYS_BEFORE
              return (
                <li key={event.id} className="flex items-start justify-between gap-3 py-3" data-testid="jatra-item">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-semibold break-words">{event.name}</span>
                    <span className="text-sm text-muted-foreground">{eventDays(event, t, locale)}</span>
                    <span className={inWindow ? 'text-sm font-semibold text-primary' : 'text-sm text-muted-foreground'}>
                      {inWindow
                        ? t('jatra.list.ready', { when: eventWhen({ ...event, daysLeft }, t) })
                        : t('jatra.list.later', { n: daysLeft - FESTIVAL_OFFER_DAYS_BEFORE })}
                    </span>
                  </div>
                  <LocalEventRemoveButton id={event.id} label={t('jatra.removeLabel', { event: event.name })} />
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section id="add" aria-labelledby="jatra-add-title" className="flex scroll-mt-20 flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="jatra-add-title" className="font-display text-lg font-bold">
          {t('jatra.add.title')}
        </h2>
        {upcoming.length >= LOCAL_EVENTS_MAX ? (
          <p className="text-sm text-muted-foreground">{t('jatra.add.full', { n: LOCAL_EVENTS_MAX })}</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{t('jatra.add.help', { days: LOCAL_EVENT_DAYS_MAX })}</p>
            <LocalEventForm />
          </>
        )}
      </section>

      <Link
        href={FESTIVAL_OFFER_PATH}
        className="flex min-h-14 items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <CalendarHeart className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-display text-lg leading-snug font-bold">{t('festOffer.title')}</span>
          <span className="text-sm text-muted-foreground">{t('jatra.festivalLink')}</span>
        </span>
        <ArrowRight aria-hidden className="size-5 shrink-0" />
      </Link>
    </div>
  )
}
