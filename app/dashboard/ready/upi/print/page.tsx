import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { UpiSheet } from '@/components/ready/upi-maker'
import { PrintButton } from '@/components/setup/print-button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { buildUpiCard } from '@/lib/ready/upi-card'

export const metadata: Metadata = { title: 'Print UPI QR', robots: { index: false } }

/** The counter UPI QR on one A4 page; printing to PDF works from the same menu (competitor features stage 3). */
export default async function UpiPrintPage() {
  const { business, profile } = await requireOnboardedBusiness()
  if (!business.upi_id) redirect('/dashboard/ready/upi')
  const brand = await getReadyBrand()
  const t = getTranslator(profile?.preferred_language)
  const language = pictureLanguage(business, profile)

  return (
    <div className="flex flex-col gap-4">
      <Link href="/dashboard/ready/upi" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline print:hidden">
        <ArrowLeft aria-hidden className="size-4" />
        {t('ready.upi.title')}
      </Link>
      <p className="text-sm text-muted-foreground print:hidden">{t('ready.upi.printHelp')}</p>
      <PrintButton label={t('ready.upi.printNow')} />
      <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-white p-2 print:max-w-none print:border-0 print:p-0">
        <UpiSheet card={buildUpiCard(business, business.upi_id, getTranslator(language), language)} brand={brand} />
      </div>
    </div>
  )
}
