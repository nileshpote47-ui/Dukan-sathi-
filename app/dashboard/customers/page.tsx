import { ArrowLeft, ArrowRight, Flag, MessageSquareHeart, QrCode, Send, ShieldCheck, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactEdit } from '@/components/customers/contact-edit'
import { PickContacts } from '@/components/customers/pick-contacts'
import { ContactActions } from '@/components/publishing/contact-actions'
import { ContactForm } from '@/components/publishing/contact-form'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMERS_SEND_PATH } from '@/lib/config/customers'
import { LOCAL_EVENTS_PATH } from '@/lib/config/local-events'
import { PROMISE_PATH } from '@/lib/config/promise'
import { readyToolPath } from '@/lib/config/ready'
import { eventsForOffer, eventWhen } from '@/lib/customers/local-events'
import { listLocalEvents } from '@/lib/data/local-events'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'
import { cn } from '@/lib/utils/cn'
import { formatDate, intlLocale, istDateKey } from '@/lib/utils/datetime'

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
 * Feature cleanup (owner's choices 2026-12-17): groups, birthdays, last visit, the "come back" message and the
 * customer file are hidden, and the crops are removed: the page is a simple customer list with offers.
 */
export default async function CustomersPage() {
  const [{ business, profile }, mode, contacts, localEvents] = await Promise.all([
    requireOnboardedBusiness(),
    getModeState(),
    listWhatsAppContacts(),
    listLocalEvents(),
  ])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const active = contacts.filter((c) => !c.opted_out_at).length
  const todayKey = istDateKey(new Date())
  // Competitor features stage 32: the nearest of the shop's own local fairs whose offer can be made now.
  const nearEvent = eventsForOffer(localEvents, todayKey)[0]

  return (
    <>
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

        <section aria-labelledby="list-title" className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="list-title" className="font-display text-lg font-bold">
              {t('customers.list', { n: active })}
            </h2>
          </div>
          {contacts.length === 0 ? (
            <EmptyState icon={Users} title={t('publishing.contacts.empty')} body={t('customers.emptyHelp')} />
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-card px-4">
              {contacts.map((contact) => {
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
                  </div>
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
                  />
                </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
