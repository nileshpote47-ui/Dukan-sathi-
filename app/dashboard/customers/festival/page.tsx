import { ArrowLeft, ArrowRight, CalendarHeart, Flag } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { FestivalOfferMaker, type FestivalChoice } from '@/components/customers/festival-offer-maker'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { exampleGroupFor } from '@/lib/config/category-examples'
import { FESTIVAL_OFFER_DAYS_BEFORE } from '@/lib/config/customers'
import { LOCAL_EVENTS_PATH } from '@/lib/config/local-events'
import { festivalsForOffer, festivalWhen, isFestivalSlug, nextFestivalAfter } from '@/lib/customers/festival-offer'
import { festivalToday } from '@/lib/customers/festival-today'
import { isAway } from '@/lib/customers/visits'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { footerLine } from '@/lib/ready/facts'
import { formatDayKey, intlLocale, istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Festival offer' }

/**
 * "सणाची ऑफर" (competitor features stage 5; Lite and Pro): for a festival in the next few days (the shop's group
 * respected), one page with the wish picture carrying the owner's own offer line, the status size, and the offer
 * message for customers who still want messages (one wa.me link each, stop line always added). Pictures and messages
 * are in the shop's post language; nothing is stored on the server and no credit is used.
 */
export default async function FestivalOfferPage({ searchParams }: PageProps<'/dashboard/customers/festival'>) {
  const [{ business, profile }, { f }] = await Promise.all([requireOnboardedBusiness(), searchParams])
  const uiLanguage = profile?.preferred_language
  const t = getTranslator(uiLanguage)
  const today = festivalToday()
  const group = exampleGroupFor(business.business_category)
  const near = festivalsForOffer(today, group)

  const header = (
    <header className="flex flex-col gap-2">
      <Link href="/dashboard" className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
        <ArrowLeft aria-hidden className="size-4" />
        {t('nav.home')}
      </Link>
      <h1 className="font-display text-2xl leading-tight font-bold">{t('festOffer.title')}</h1>
      <p className="text-muted-foreground">{t('festOffer.help')}</p>
    </header>
  )

  // Competitor features stage 32: the shop's own local fairs and festivals that the calendar does not know.
  const jatraLink = (
    <Link
      href={LOCAL_EVENTS_PATH}
      data-testid="festival-jatra-link"
      className="flex min-h-14 items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Flag className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-display text-lg leading-snug font-bold">{t('jatra.title')}</span>
        <span className="text-sm text-muted-foreground">{t('jatra.cardHelp')}</span>
      </span>
      <ArrowRight aria-hidden className="size-5 shrink-0" />
    </Link>
  )

  if (near.length === 0) {
    const next = nextFestivalAfter(today, group)
    return (
      <div className="flex flex-col gap-5">
        {header}
        <EmptyState
          icon={CalendarHeart}
          title={t('festOffer.none.title', { n: FESTIVAL_OFFER_DAYS_BEFORE })}
          body={
            next
              ? t('festOffer.none.next', { festival: t(`festival.${next.slug}` as MessageKey), date: formatDayKey(next.date, intlLocale(uiLanguage)), n: FESTIVAL_OFFER_DAYS_BEFORE })
              : t('festOffer.none.body')
          }
        />
        {jatraLink}
      </div>
    )
  }

  const [contacts, brand] = await Promise.all([listWhatsAppContacts(), getReadyBrand()])
  const language = pictureLanguage(business, profile)
  const pt = getTranslator(language)
  const festivals: FestivalChoice[] = near.map((n) => ({
    slug: n.slug,
    label: t(`festival.${n.slug}` as MessageKey),
    when: festivalWhen(n, t),
    wish: pt(`greet.festival.${n.slug}` as MessageKey),
  }))
  const picked = typeof f === 'string' && isFestivalSlug(f) && near.some((n) => n.slug === f) ? f : near[0].slug
  // Competitor features stage 28: customers who have not come for a long time get their own chip.
  const todayKey = istDateKey(new Date())
  const customers = contacts
    .filter((c) => !c.opted_out_at)
    // Competitor features stage 21: the group, so the send list can show one group at a time.
    .map((c) => ({ id: c.id, name: c.name?.trim() || c.phone_e164, phone: c.phone_e164, group: c.customer_group, away: isAway(c.last_visit_on, todayKey) }))

  return (
    <div className="flex flex-col gap-5">
      {header}
      <FestivalOfferMaker
        key={picked}
        festivals={festivals}
        initial={picked}
        customers={customers}
        shopName={business.business_name}
        footerLine={footerLine(business, pt, language)}
        brand={brand}
        wishLine={pt('greet.festival.line')}
        optOutLine={pt('customers.send.optOutLine')}
      />
      {jatraLink}
    </div>
  )
}
