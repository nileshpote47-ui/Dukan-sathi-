import { ListOrdered } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ItemListMaker } from '@/components/ready/item-list-maker'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMERS_PATH } from '@/lib/config/customers'
import { RATE_CARD_TITLES } from '@/lib/config/ready'
import { isAway } from '@/lib/customers/visits'
import { listOfferings } from '@/lib/data/offerings'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getOpenWebsiteUrl, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { stepHref } from '@/lib/profile/journey'
import { footerLine } from '@/lib/ready/facts'
import type { ListItem } from '@/lib/ready/item-list'
import { cn } from '@/lib/utils/cn'
import { formatLongDate, intlLocale, istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'WhatsApp list' }

/**
 * "WhatsApp वस्तूंची यादी" (competitor features stage 20; Lite and Pro): a numbered list of the shop's own products and
 * services with the owner's own prices, so customers can answer with a number. Shared or copied from the owner's
 * phone, or sent to customers who agreed, one at a time from the owner's own WhatsApp (with the stop line). The
 * message is in the shop's post language (customers read it). Nothing is stored or sent by the app; no credit is used.
 */
export default async function ItemListPage() {
  const { business, profile } = await requireOnboardedBusiness()
  const [offerings, websiteUrl, contacts] = await Promise.all([listOfferings(), getOpenWebsiteUrl(), listWhatsAppContacts()])
  const t = getTranslator(profile?.preferred_language)
  const language = pictureLanguage(business, profile)
  const pt = getTranslator(language)
  const offeringsHref = stepHref('offerings', 'list')
  const items: ListItem[] = offerings.map((o) => ({ id: o.id, name: o.name, kind: o.kind, price: o.priceText ?? '' }))
  // Competitor features stage 28: customers who have not come for a long time get their own chip.
  const todayKey = istDateKey(new Date())
  const customers = contacts
    .filter((c) => !c.opted_out_at)
    // Competitor features stage 21: the group, so the send list can show one group at a time.
    .map((c) => ({ id: c.id, name: c.name?.trim() || c.phone_e164, phone: c.phone_e164, group: c.customer_group, away: isAway(c.last_visit_on, todayKey) }))
  // Digits as 1, 2, 3 like the prices and the phone number.
  const date = formatLongDate(new Date().toISOString(), `${intlLocale(language)}-u-nu-latn`)
  const headings = Object.fromEntries(
    RATE_CARD_TITLES.map((key) => [key, key === 'today' ? pt('ready.list.todayHeading', { date }) : pt(`ready.rate.picture.${key}`)]),
  ) as Record<(typeof RATE_CARD_TITLES)[number], string>

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.list.title')} help={t('ready.list.help')} tool="list" />
      {items.length === 0 ? (
        <EmptyState
          icon={ListOrdered}
          title={t('ready.rate.emptyTitle')}
          body={t('ready.list.emptyHelp')}
          action={
            <Link href={offeringsHref} className={cn(buttonVariants({ size: 'lg' }), 'rounded-2xl')}>
              {t('ready.rate.addItems')}
            </Link>
          }
        />
      ) : (
        <ItemListMaker
          items={items}
          headings={headings}
          words={{
            shop: business.business_name,
            products: pt('ready.list.products'),
            services: pt('ready.list.services'),
            orderLine: pt('ready.list.orderLine'),
            websiteLine: websiteUrl ? pt('ready.list.websiteLine', { url: websiteUrl }) : '',
            footerLine: footerLine(business, pt, language),
          }}
          optOutLine={pt('customers.send.optOutLine')}
          customers={customers}
          offeringsHref={offeringsHref}
          customersHref={CUSTOMERS_PATH}
        />
      )}
    </div>
  )
}
