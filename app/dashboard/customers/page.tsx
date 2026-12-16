import { ArrowLeft, ArrowRight, Cake, CalendarCheck, CalendarClock, FileSpreadsheet, Flag, HeartHandshake, MessageSquareHeart, Plus, QrCode, Send, ShieldCheck, Sprout, Tag, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactEdit } from '@/components/customers/contact-edit'
import { CustomerGroupsProvider } from '@/components/customers/group-field'
import { GroupManage } from '@/components/customers/group-manage'
import { PickContacts } from '@/components/customers/pick-contacts'
import { ContactActions } from '@/components/publishing/contact-actions'
import { ContactForm } from '@/components/publishing/contact-form'
import { buttonVariants } from '@/components/ui/button'
import { chipVariants } from '@/components/ui/chip'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CROPS_PATH, type CropKind } from '@/lib/config/crops'
import { BIRTHDAYS_PATH, COMEBACK_PATH, CUSTOMER_AWAY_DAYS, CUSTOMERS_FILE_PATH, CUSTOMERS_PATH, CUSTOMERS_SEND_PATH } from '@/lib/config/customers'
import { LOCAL_EVENTS_PATH } from '@/lib/config/local-events'
import { PROMISE_PATH } from '@/lib/config/promise'
import { readyToolPath } from '@/lib/config/ready'
import { birthdayOf, birthdaysToday, formatBirthday } from '@/lib/customers/birthdays'
import { daysSinceSowing, dueReminders, isFarmShop } from '@/lib/customers/crops'
import { AWAY_PARAM, groupCounts, groupFilterFrom, type GroupFilter, groupQuery, inGroup, sameFilter, UNGROUPED_PARAM } from '@/lib/customers/groups'
import { eventsForOffer, eventWhen } from '@/lib/customers/local-events'
import { isAway, visitLabel, type VisitLabel } from '@/lib/customers/visits'
import { listCropSteps, listCustomerCrops } from '@/lib/data/crops'
import { listLocalEvents } from '@/lib/data/local-events'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'
import { cn } from '@/lib/utils/cn'
import { formatDate, formatDayKeyWithYear, intlLocale, istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'My customers' }

/**
 * "माझे ग्राहक" (competitor features stage 3; Lite and Pro, owner's decision 2026-12-12): customers who agreed to get
 * the shop's offers on WhatsApp. Picked from the phone's contacts (with one consent tick) or added one by one; a
 * customer who says "नको" is marked so and never offered a send button again. Stage 4: each customer's name and
 * birthday can be changed, today's birthdays link to the wishes page, and the "ऑफरसाठी जोडा" QR brings new customers.
 * Stage 21: each customer can be in one group of the owner's own words; chips show one group at a time
 * (`?group=<name>`, `?ungrouped=1`), and a shown group can get an offer, a new name, or be removed. Stage 28: "आज आले"
 * notes the day a customer came (or the owner sets it in the edit form); customers whose last noted visit is
 * CUSTOMER_AWAY_DAYS or more days ago show together (`?away=1`) and can get an offer, like a group. Stage 29: farm
 * shops (or shops that noted crops) see each customer's crops, "पीक जोडा" and the "शेतकरी आणि पिकं" card.
 */
export default async function CustomersPage({ searchParams }: PageProps<'/dashboard/customers'>) {
  const [{ business, profile }, mode, contacts, crops, cropSteps, localEvents] = await Promise.all([
    requireOnboardedBusiness(),
    getModeState(),
    listWhatsAppContacts(),
    listCustomerCrops(),
    listCropSteps(),
    listLocalEvents(),
  ])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const active = contacts.filter((c) => !c.opted_out_at).length
  // Competitor features stage 4: customers (who still want messages) with a birthday today, in India time.
  const withBirthday = contacts.flatMap((c) => {
    const birthday = c.opted_out_at ? null : birthdayOf(c)
    return birthday ? [{ id: c.id, name: c.name ?? c.phone_e164, phone: c.phone_e164, birthday }] : []
  })
  const todayKey = istDateKey(new Date())
  const today = birthdaysToday(withBirthday, todayKey)
  // Competitor features stage 32: the nearest of the shop's own local fairs whose offer can be made now.
  const nearEvent = eventsForOffer(localEvents, todayKey)[0]
  // Competitor features stage 21: the shop's groups, and which customers the list shows.
  const groups = groupCounts(
    contacts.map((c) => ({ group: c.customer_group })),
    profile?.preferred_language ?? 'mr',
  )
  const groupNames = groups.map((g) => g.name)
  const ungrouped = contacts.filter((c) => !c.customer_group).length
  const params = await searchParams
  // Competitor features stage 28: customers who have not come for CUSTOMER_AWAY_DAYS days (by the noted last visit).
  const awayIds = new Set(contacts.filter((c) => isAway(c.last_visit_on, todayKey)).map((c) => c.id))
  const activeAway = contacts.filter((c) => awayIds.has(c.id) && !c.opted_out_at).length
  const filter = groupFilterFrom(params.group, groupNames, params[UNGROUPED_PARAM], params[AWAY_PARAM])
  const shown = contacts.filter((c) => inGroup({ group: c.customer_group, away: awayIds.has(c.id) }, filter))
  const activeShown = shown.filter((c) => !c.opted_out_at).length
  const filterChips: { filter: GroupFilter; label: string }[] = [
    { filter: { kind: 'all' }, label: t('customers.group.all', { n: contacts.length }) },
    ...groups.map((g) => ({ filter: { kind: 'group', name: g.name } as GroupFilter, label: t('customers.group.count', { name: g.name, n: g.count }) })),
    ...(groups.length > 0 && ungrouped > 0 ? [{ filter: { kind: 'none' } as GroupFilter, label: t('customers.group.noneCount', { n: ungrouped }) }] : []),
    ...(awayIds.size > 0 ? [{ filter: { kind: 'away' } as GroupFilter, label: t('customers.away.chip', { days: CUSTOMER_AWAY_DAYS, n: awayIds.size }) }] : []),
  ]
  // Competitor features stage 29: farm shops (or shops that already noted crops) see the crops card and crop lines.
  const showCrops = isFarmShop(business.business_category) || crops.length > 0 || cropSteps.length > 0
  const cropsOf = (contactId: string) => crops.filter((c) => c.contactId === contactId)
  const activeIds = new Set(contacts.filter((c) => !c.opted_out_at).map((c) => c.id))
  const cropsDue = dueReminders(crops, cropSteps, todayKey).filter((r) => activeIds.has(r.crop.contactId)).length
  const cropName = (crop: CropKind) => t(`crops.kind.${crop}`)
  const visitText = (label: VisitLabel, day: string) =>
    label.kind === 'today'
      ? t('customers.visit.today')
      : label.kind === 'yesterday'
        ? t('customers.visit.yesterday')
        : t('customers.visit.daysAgo', { n: label.days, date: formatDayKeyWithYear(day, locale) })

  return (
    <CustomerGroupsProvider groups={groupNames}>
      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-2">
          <Link href="/dashboard/my-dukaan" className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
            <ArrowLeft aria-hidden className="size-4" />
            {t(mode.mode === 'LITE' ? 'nav.lite.shop' : 'nav.myDukaan')}
          </Link>
          <h1 className="font-display text-2xl leading-tight font-bold">{t('customers.title')}</h1>
          <p className="text-muted-foreground">{t('customers.help')}</p>
        </header>

        {active > 0 && (
          <Link href={CUSTOMERS_SEND_PATH} className={cn(buttonVariants({ variant: 'accent', size: 'xl' }), 'w-full rounded-2xl')}>
            <Send aria-hidden className="size-5" />
            {t('customers.sendOffer', { n: active })}
          </Link>
        )}

        <div className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="flex min-w-0 flex-col">
            <p>{t('customers.policy')}</p>
            {/* Competitor features stage 27: the public promise that the customers stay the shop's. */}
            <Link href={PROMISE_PATH} className="inline-flex min-h-11 items-center self-start font-semibold text-primary underline-offset-4 hover:underline">
              {t('promise.customersLink')}
            </Link>
          </div>
        </div>

        {today.length > 0 && (
          <Link
            href={BIRTHDAYS_PATH}
            className="flex min-h-14 items-center gap-3 rounded-2xl border border-accent/50 bg-accent-soft px-4 py-3 font-semibold transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Cake aria-hidden className="size-6 shrink-0" />
            <span className="flex-1">{t('customers.bday.todayBanner', { names: today.map((c) => c.name).join(', ') })}</span>
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        )}

        {/* Competitor features stage 28: customers who have not come for a long time, to invite back with an offer. */}
        {activeAway > 0 && filter.kind !== 'away' && (
          <Link
            href={`${CUSTOMERS_PATH}${groupQuery({ kind: 'away' })}#list-title`}
            data-testid="customers-away-banner"
            className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 font-semibold shadow-card transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <CalendarClock aria-hidden className="size-6 shrink-0 text-primary" />
            <span className="flex-1">{t('customers.away.banner', { n: activeAway, days: CUSTOMER_AWAY_DAYS })}</span>
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        )}

        <section aria-labelledby="grow-title" className="flex items-start gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <QrCode className="size-5" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h2 id="grow-title" className="font-display text-lg leading-snug font-bold">
              {t('customers.grow.title')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('customers.grow.help')}</p>
            <Link href={readyToolPath('join')} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
              {t('customers.grow.open')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </section>

        <section aria-labelledby="pick-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
          <h2 id="pick-title" className="font-display text-lg font-bold">
            {t('customers.pick.title')}
          </h2>
          <p className="text-sm text-muted-foreground">{t('customers.pick.help')}</p>
          <PickContacts businessName={business.business_name} />
        </section>

        <details className="group rounded-3xl border border-border bg-card p-4 shadow-card">
          <summary className="flex min-h-11 cursor-pointer list-none items-center font-display text-lg font-bold">{t('customers.addOne')}</summary>
          <div className="mt-3">
            <ContactForm businessName={business.business_name} />
          </div>
        </details>

        <Link
          href={CUSTOMERS_FILE_PATH}
          className="flex min-h-14 items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <FileSpreadsheet className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-display text-lg leading-snug font-bold">{t('customers.file.cardTitle')}</span>
            <span className="text-sm text-muted-foreground">{t('customers.file.cardHelp')}</span>
          </span>
          <ArrowRight aria-hidden className="size-5 shrink-0" />
        </Link>

        {/* Competitor features stage 23: ask for a Google review, one customer at a time, every customer the same way. */}
        <Link
          href={readyToolPath('review')}
          data-testid="customers-review-link"
          className="flex min-h-14 items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-card transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <MessageSquareHeart className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-display text-lg leading-snug font-bold">{t('customers.review.cardTitle')}</span>
            <span className="text-sm text-muted-foreground">{t('customers.review.cardHelp')}</span>
          </span>
          <ArrowRight aria-hidden className="size-5 shrink-0" />
        </Link>

        {/* Competitor features stage 32: the shop's own local fairs and festivals (जत्रा, उत्सव), with an offer page. */}
        <Link
          href={nearEvent ? `${LOCAL_EVENTS_PATH}?e=${nearEvent.id}` : LOCAL_EVENTS_PATH}
          data-testid="customers-jatra-link"
          className={cn(
            'flex min-h-14 items-center gap-3 rounded-3xl border p-4 shadow-card transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring',
            nearEvent ? 'border-accent/50 bg-accent-soft' : 'border-border bg-card',
          )}
        >
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Flag className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-display text-lg leading-snug font-bold">{t('jatra.title')}</span>
            <span className={cn('text-sm break-words', nearEvent ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
              {nearEvent ? t('festOffer.home.when', { festival: nearEvent.name, when: eventWhen(nearEvent, t) }) : t('jatra.cardHelp')}
            </span>
          </span>
          <ArrowRight aria-hidden className="size-5 shrink-0" />
        </Link>

        {/* Competitor features stage 29: farmers' crops and the shop's own crop reminders (farm shops). */}
        {showCrops && (
          <Link
            href={CROPS_PATH}
            data-testid="customers-crops-link"
            className={cn(
              'flex min-h-14 items-center gap-3 rounded-3xl border p-4 shadow-card transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring',
              cropsDue > 0 ? 'border-accent/50 bg-accent-soft' : 'border-border bg-card',
            )}
          >
            <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Sprout className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-display text-lg leading-snug font-bold">{t('crops.cardTitle')}</span>
              <span className={cn('text-sm', cropsDue > 0 ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                {cropsDue > 0 ? t('crops.cardDue', { n: cropsDue }) : t('crops.cardHelp')}
              </span>
            </span>
            <ArrowRight aria-hidden className="size-5 shrink-0" />
          </Link>
        )}

        <section aria-labelledby="list-title" className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="list-title" className="font-display text-lg font-bold">
              {t('customers.list', { n: active })}
            </h2>
            <Link href={BIRTHDAYS_PATH} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline">
              <Cake aria-hidden className="size-4" />
              {t('customers.bday.link')}
            </Link>
          </div>
          {contacts.length > 0 && <p className="text-sm text-muted-foreground">{t('customers.visit.tip')}</p>}
          {(groups.length > 0 || awayIds.size > 0) && (
            <nav aria-label={t('customers.group.filter')} className="flex flex-wrap gap-2">
              {filterChips.map((chip) => {
                const selected = sameFilter(chip.filter, filter)
                return (
                  <Link
                    key={chip.filter.kind === 'group' ? `g:${chip.filter.name}` : chip.filter.kind}
                    href={`${CUSTOMERS_PATH}${groupQuery(chip.filter)}`}
                    scroll={false}
                    aria-current={selected ? 'page' : undefined}
                    className={chipVariants({ selected })}
                  >
                    {chip.label}
                  </Link>
                )
              })}
            </nav>
          )}
          {filter.kind === 'group' && (
            <div className="flex flex-col gap-2">
              {activeShown > 0 && (
                <Link href={`${CUSTOMERS_SEND_PATH}${groupQuery(filter)}`} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
                  <Send aria-hidden className="size-5" />
                  {t('customers.group.sendTo', { name: filter.name, n: activeShown })}
                </Link>
              )}
              <GroupManage key={filter.name} name={filter.name} />
            </div>
          )}
          {filter.kind === 'away' && (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-muted-foreground">{t('customers.away.help', { days: CUSTOMER_AWAY_DAYS })}</p>
              {activeShown > 0 && (
                <>
                  {/* Competitor features stage 30: the ready "परत या" message, each customer by name. */}
                  <Link href={COMEBACK_PATH} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
                    <HeartHandshake aria-hidden className="size-5" />
                    {t('comeback.open', { n: activeShown })}
                  </Link>
                  <Link href={`${CUSTOMERS_SEND_PATH}${groupQuery(filter)}`} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
                    <Send aria-hidden className="size-5" />
                    {t('customers.away.sendTo', { n: activeShown })}
                  </Link>
                </>
              )}
            </div>
          )}
          {contacts.length === 0 ? (
            <EmptyState icon={Users} title={t('publishing.contacts.empty')} body={t('customers.emptyHelp')} />
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-card px-4">
              {shown.map((contact) => {
                const visit = visitLabel(contact.last_visit_on, todayKey)
                return (
                <li key={contact.id} className="flex flex-col gap-2 py-3" aria-label={contact.name ?? contact.phone_e164}>
                  <div className="min-w-0">
                    <p className={cn('truncate font-semibold', contact.opted_out_at && 'text-muted-foreground line-through')}>{contact.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {contact.phone_e164} ·{' '}
                      {contact.opted_out_at
                        ? t('customers.saidNo')
                        : t('publishing.contacts.optedIn', { date: formatDate(contact.opt_in_at, locale) })}{' '}
                      · {t(`publishing.contacts.source.${contact.opt_in_source}` as MessageKey)}
                    </p>
                    {contact.customer_group && (
                      <p className="mt-1 inline-flex max-w-full items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-sm font-medium text-primary">
                        <Tag aria-hidden className="size-3.5 shrink-0" />
                        <span className="truncate">{t('customers.group.badge', { name: contact.customer_group })}</span>
                      </p>
                    )}
                    {birthdayOf(contact) && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-sm">
                        <Cake aria-hidden className="size-4 shrink-0 text-primary" />
                        {t('customers.bday.on', { date: formatBirthday(birthdayOf(contact)!, locale) })}
                      </p>
                    )}
                    {visit && contact.last_visit_on && (
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm" data-testid="customer-last-visit">
                        <CalendarCheck aria-hidden className="size-4 shrink-0 text-primary" />
                        <span>{visitText(visit, contact.last_visit_on)}</span>
                        {visit.kind === 'days' && visit.away && (
                          <span className="rounded-full border border-accent/50 bg-accent-soft px-2 py-0.5 text-xs font-semibold text-foreground">{t('customers.visit.away')}</span>
                        )}
                      </p>
                    )}
                  </div>
                  {showCrops && (
                    <div className="flex flex-col gap-0.5" data-testid="customer-crops">
                      {cropsOf(contact.id).map((crop) => {
                        const days = daysSinceSowing(crop.sownOn, todayKey) ?? 0
                        return (
                          <p key={crop.id} className="flex items-center gap-1.5 text-sm">
                            <Sprout aria-hidden className="size-4 shrink-0 text-primary" />
                            {days === 0
                              ? t('crops.sownToday', { crop: cropName(crop.crop) })
                              : t('crops.sownDays', { crop: cropName(crop.crop), days, date: formatDayKeyWithYear(crop.sownOn, locale) })}
                          </p>
                        )
                      })}
                      <Link
                        href={`${CROPS_PATH}?customer=${contact.id}#add`}
                        aria-label={t('crops.addForLabel', { name: contact.name ?? contact.phone_e164 })}
                        className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-primary hover:underline"
                      >
                        <Plus aria-hidden className="size-4" />
                        {t('crops.addFor')}
                      </Link>
                    </div>
                  )}
                  <ContactEdit
                    id={contact.id}
                    name={contact.name ?? contact.phone_e164}
                    group={contact.customer_group ?? null}
                    birthdayMonth={contact.birthday_month ?? null}
                    birthdayDay={contact.birthday_day ?? null}
                    lastVisit={contact.last_visit_on ?? null}
                  />
                  <ContactActions
                    contactId={contact.id}
                    optedOut={Boolean(contact.opted_out_at)}
                    name={contact.name ?? contact.phone_e164}
                    visitedToday={visit?.kind === 'today'}
                  />
                </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </CustomerGroupsProvider>
  )
}
