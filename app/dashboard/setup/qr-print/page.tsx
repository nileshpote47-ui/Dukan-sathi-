import { ArrowLeft, Star } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PrintButton } from '@/components/setup/print-button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { GOOGLE_REVIEW_LINK_HOSTS } from '@/lib/config/setup'
import { getSetupState } from '@/lib/data/setup'
import { getTranslator } from '@/lib/i18n'
import { qrSvg } from '@/lib/setup/qr'
import { googleLink } from '@/lib/validation/setup'

export const metadata: Metadata = { title: 'Print Review QR', robots: { index: false } }

/**
 * The Review QR card to print and keep at the counter (master prompt 9): the shop's name, one line asking for a
 * review and the QR made from the owner's saved Google review link. Printing to PDF works from the same menu.
 */
export default async function ReviewQrPrintPage() {
  const [{ business, profile }, state] = await Promise.all([requireOnboardedBusiness(), getSetupState()])
  const link = state?.setup?.google_review_url ? googleLink(state.setup.google_review_url, GOOGLE_REVIEW_LINK_HOSTS) : null
  if (!link) redirect('/dashboard/setup/review-qr')
  const t = getTranslator(profile?.preferred_language)

  return (
    <div className="flex flex-col gap-4">
      <Link href="/dashboard/setup/review-qr" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline print:hidden">
        <ArrowLeft aria-hidden className="size-4" />
        {t('setup.step.REVIEW_QR.title')}
      </Link>
      <article className="print-only mx-auto flex w-full max-w-sm flex-col items-center gap-3 rounded-3xl border-2 border-foreground/80 bg-white p-6 text-center text-[#14110f] print:border-black">
        <p className="font-display text-2xl leading-snug font-bold">{business.business_name}</p>
        <p className="flex items-center gap-1 text-[#b26b00]" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} className="size-6 fill-current" />
          ))}
        </p>
        <p className="text-lg font-semibold">{t('setup.qr.cardLine')}</p>
        <div role="img" aria-label={t('setup.qr.alt')} className="w-full max-w-64 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg(link, 512) }} />
        <p className="text-sm">{t('setup.qr.cardHow')}</p>
      </article>
      <p className="text-center text-sm text-muted-foreground print:hidden">{t('setup.qr.printHelp')}</p>
      <PrintButton label={t('setup.qr.printNow')} />
    </div>
  )
}
