import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { VisitingCardSheet } from '@/components/ready/visiting-card-maker'
import { PrintButton } from '@/components/setup/print-button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { VISITING_CARDS_PER_SHEET } from '@/lib/config/ready'
import { getOpenWebsiteUrl, getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { buildVisitingCard } from '@/lib/ready/facts'

export const metadata: Metadata = { title: 'Print visiting cards', robots: { index: false } }

/** One A4 sheet of visiting cards with light cut lines; printing to PDF works from the same menu. */
export default async function VisitingCardPrintPage() {
  const { business, profile } = await requireOnboardedBusiness()
  const [brand, websiteUrl] = await Promise.all([getReadyBrand(), getOpenWebsiteUrl()])
  const t = getTranslator(profile?.preferred_language)
  const language = pictureLanguage(business, profile)
  const { card } = buildVisitingCard(business, websiteUrl, getTranslator(language), language)

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/dashboard/ready/visiting-card"
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline print:hidden"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t('ready.card.title')}
      </Link>
      <p className="text-sm text-muted-foreground print:hidden">{t('ready.card.printHelp', { n: VISITING_CARDS_PER_SHEET })}</p>
      <PrintButton label={t('ready.card.printNow')} />
      {/* Shown smaller on a phone screen; printed at its real size. */}
      <div className="self-center overflow-hidden rounded-2xl border border-border bg-white p-2 [zoom:0.48] sm:[zoom:1] print:overflow-visible print:border-0 print:p-0 print:[zoom:1]">
        <VisitingCardSheet card={card} brand={brand} />
      </div>
    </div>
  )
}
