import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { StandSheet } from '@/components/ready/stand-maker'
import { PrintButton } from '@/components/setup/print-button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { readyToolPath } from '@/lib/config/ready'
import { GOOGLE_REVIEW_LINK_HOSTS } from '@/lib/config/setup'
import { getJoinPageUrl } from '@/lib/data/join'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getSetupState } from '@/lib/data/setup'
import { getTranslator } from '@/lib/i18n'
import { buildQrStand, chosenBlocks, parseStandKinds } from '@/lib/ready/stand'
import { googleLink } from '@/lib/validation/setup'

export const metadata: Metadata = { title: 'Print QR stand', robots: { index: false } }

/** The QR stand on one A4 page with the QR codes the owner kept ticked (`?show=`); printing to PDF works from the same menu. */
export default async function QrStandPrintPage({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
  const [{ business, profile }, state, { show }, joinUrl] = await Promise.all([requireOnboardedBusiness(), getSetupState(), searchParams, getJoinPageUrl()])
  const language = pictureLanguage(business, profile)
  const reviewLink = state?.setup?.google_review_url ? googleLink(state.setup.google_review_url, GOOGLE_REVIEW_LINK_HOSTS) : null
  // Competitor features stage 33: the join QR opens the shop's join page (customers add themselves).
  const stand = buildQrStand(business, reviewLink, getTranslator(language), language, joinUrl)
  const chosen = parseStandKinds(show)
  const blocks = chosenBlocks(stand, chosen)
  if (blocks.length === 0) redirect(readyToolPath('stand'))
  const brand = await getReadyBrand()
  const t = getTranslator(profile?.preferred_language)

  return (
    <div className="flex flex-col gap-4">
      <Link href={readyToolPath('stand')} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline print:hidden">
        <ArrowLeft aria-hidden className="size-4" />
        {t('ready.stand.title')}
      </Link>
      <p className="text-sm text-muted-foreground print:hidden">{t('ready.upi.printHelp')}</p>
      <PrintButton label={t('ready.upi.printNow')} />
      <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-white p-2 print:max-w-none print:border-0 print:p-0">
        <StandSheet stand={stand} chosen={blocks.map((block) => block.kind)} brand={brand} />
      </div>
    </div>
  )
}
