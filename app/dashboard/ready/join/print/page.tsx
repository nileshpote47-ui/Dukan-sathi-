import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { JoinSheet } from '@/components/ready/join-maker'
import { PrintButton } from '@/components/setup/print-button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getJoinPageUrl } from '@/lib/data/join'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { buildJoinCard } from '@/lib/ready/join'

export const metadata: Metadata = { title: 'Print QR to join for offers', robots: { index: false } }

/** The "ऑफरसाठी जोडा" QR on one A4 page; printing to PDF works from the same menu (competitor features stage 4). */
export default async function JoinPrintPage() {
  const [{ business, profile }, joinUrl] = await Promise.all([requireOnboardedBusiness(), getJoinPageUrl()])
  const language = pictureLanguage(business, profile)
  const card = buildJoinCard(business, getTranslator(language), language, joinUrl)
  if (!card) redirect('/dashboard/ready/join')
  const brand = await getReadyBrand()
  const t = getTranslator(profile?.preferred_language)

  return (
    <div className="flex flex-col gap-4">
      <Link href="/dashboard/ready/join" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline print:hidden">
        <ArrowLeft aria-hidden className="size-4" />
        {t('ready.join.title')}
      </Link>
      <p className="text-sm text-muted-foreground print:hidden">{t('ready.upi.printHelp')}</p>
      <PrintButton label={t('ready.upi.printNow')} />
      <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-white p-2 print:max-w-none print:border-0 print:p-0">
        <JoinSheet card={card} brand={brand} />
      </div>
    </div>
  )
}
