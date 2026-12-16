import { ArrowLeft, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { OfferSender, type OfferPiece } from '@/components/customers/offer-sender'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMERS_PATH } from '@/lib/config/customers'
import { AWAY_PARAM, groupFilterFrom, UNGROUPED_PARAM } from '@/lib/customers/groups'
import { priceLines } from '@/lib/customers/offer'
import { isAway } from '@/lib/customers/visits'
import { listOfferings } from '@/lib/data/offerings'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getOpenWebsiteUrl, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Send an offer' }

/**
 * "ग्राहकांना ऑफर पाठवा" (competitor features stage 3; Lite and Pro): one message, sent one customer at a time from the
 * owner's own WhatsApp. Only customers who still want messages are listed. The ready pieces come from the shop's
 * saved prices and open website, written in the shop's post language (customers read them); no credit is used.
 * Stage 21: `?group=<name>` (or `?ungrouped=1`) opens the list on one group of customers; stage 28: `?away=1` on the
 * customers who have not come for a long time.
 */
export default async function SendOfferPage({ searchParams }: PageProps<'/dashboard/customers/send'>) {
  const { business, profile } = await requireOnboardedBusiness()
  const [contacts, offerings, websiteUrl] = await Promise.all([listWhatsAppContacts(), listOfferings(), getOpenWebsiteUrl()])
  const t = getTranslator(profile?.preferred_language)
  const pt = getTranslator(pictureLanguage(business, profile))
  // Competitor features stage 28: customers who have not come for a long time get their own chip.
  const todayKey = istDateKey(new Date())
  const customers = contacts
    .filter((c) => !c.opted_out_at)
    .map((c) => ({ id: c.id, name: c.name?.trim() || c.phone_e164, phone: c.phone_e164, group: c.customer_group, away: isAway(c.last_visit_on, todayKey) }))
  const params = await searchParams
  const initialFilter = groupFilterFrom(
    params.group,
    customers.flatMap((c) => (c.group ? [c.group] : [])),
    params[UNGROUPED_PARAM],
    params[AWAY_PARAM],
  )
  const prices = priceLines(
    offerings.map((o) => ({ name: o.name, price: o.priceText })),
    pt('customers.send.piece.pricesHeading'),
  )
  const pieces: OfferPiece[] = [
    { key: 'offer', label: t('customers.send.add.offer'), text: pt('customers.send.piece.offer', { shop: business.business_name }) },
    ...(prices ? [{ key: 'prices', label: t('customers.send.add.prices'), text: prices }] : []),
    ...(websiteUrl ? [{ key: 'website', label: t('customers.send.add.website'), text: pt('customers.send.piece.website', { url: websiteUrl }) }] : []),
  ]

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={CUSTOMERS_PATH} className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t('customers.title')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('customers.send.title')}</h1>
        <p className="text-muted-foreground">{t('customers.send.help')}</p>
      </header>
      {customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('customers.send.emptyTitle')}
          body={t('customers.emptyHelp')}
          action={
            <Link href={CUSTOMERS_PATH} className={cn(buttonVariants({ size: 'lg' }), 'rounded-2xl')}>
              {t('customers.add')}
            </Link>
          }
        />
      ) : (
        <OfferSender customers={customers} pieces={pieces} optOutLine={pt('customers.send.optOutLine')} initialFilter={initialFilter} />
      )}
    </div>
  )
}
