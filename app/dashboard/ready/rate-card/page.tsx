import { Tags } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { RateCardMaker } from '@/components/ready/rate-card-maker'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { listOfferings } from '@/lib/data/offerings'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { stepHref } from '@/lib/profile/journey'
import { footerLine, type RateItem } from '@/lib/ready/facts'
import { cn } from '@/lib/utils/cn'
import { formatLongDate, intlLocale } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Rate card' }

/** "दरपत्रक / आजचे भाव" (competitor features stage 2): from the shop's own products, services and prices. */
export default async function RateCardPage() {
  const { business, profile } = await requireOnboardedBusiness()
  const [offerings, brand] = await Promise.all([listOfferings(), getReadyBrand()])
  const t = getTranslator(profile?.preferred_language)
  // The picture is read by customers: written in the shop's post language.
  const language = pictureLanguage(business, profile)
  const pt = getTranslator(language)
  const offeringsHref = stepHref('offerings', 'rates')
  const items: RateItem[] = offerings.map((o) => ({ id: o.id, name: o.name, kind: o.kind, price: o.priceText ?? '' }))

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.rate.title')} help={t('ready.rate.help')} tool="rate-card" />
      {items.length === 0 ? (
        <EmptyState
          icon={Tags}
          title={t('ready.rate.emptyTitle')}
          body={t('ready.rate.emptyHelp')}
          action={
            <Link href={offeringsHref} className={cn(buttonVariants({ size: 'lg' }), 'rounded-2xl')}>
              {t('ready.rate.addItems')}
            </Link>
          }
        />
      ) : (
        <RateCardMaker
          items={items}
          titles={{ today: pt('ready.rate.picture.today'), list: pt('ready.rate.picture.list'), services: pt('ready.rate.picture.services') }}
          // Digits as 1, 2, 3 like the prices and the phone number.
          dateText={formatLongDate(new Date().toISOString(), `${intlLocale(language)}-u-nu-latn`)}
          shopName={business.business_name}
          footerLine={footerLine(business, pt, language)}
          brand={brand}
          offeringsHref={offeringsHref}
        />
      )}
    </div>
  )
}
