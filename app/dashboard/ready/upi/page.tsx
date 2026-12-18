import { ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { UpiForm, UpiMaker } from '@/components/ready/upi-maker'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { buildUpiCard } from '@/lib/ready/upi-card'

export const metadata: Metadata = { title: 'UPI payment QR' }

/**
 * "UPI पेमेंट QR" (competitor features stage 3; Lite and Pro): a "scan and pay" picture for the counter from the shop's
 * own UPI ID, saved in the profile (owner's decision 2026-12-12). The app takes no payment; the page asks the owner to
 * check the ID with ₹1 from another phone before putting the QR on the counter.
 */
export default async function UpiPage() {
  const { business, profile } = await requireOnboardedBusiness()
  const t = getTranslator(profile?.preferred_language)
  const upiId = business.upi_id

  if (!upiId) {
    return (
      <div className="flex flex-col gap-5">
        <ReadyHeader t={t} title={t('ready.upi.title')} help={t('ready.upi.help')} tool="upi" />
        <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
          <h2 className="font-display text-lg font-bold">{t('ready.upi.addTitle')}</h2>
          <UpiForm initial="" />
        </section>
      </div>
    )
  }

  const language = pictureLanguage(business, profile)
  const brand = await getReadyBrand()
  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.upi.title')} help={t('ready.upi.help')} tool="upi" />
      <section aria-labelledby="upi-check" className="flex flex-col gap-2 rounded-2xl border border-accent/50 bg-accent-soft p-4">
        <h2 id="upi-check" className="flex items-center gap-2 font-display text-lg font-bold">
          <ShieldCheck aria-hidden className="size-5 shrink-0" />
          {t('ready.upi.checkTitle')}
        </h2>
        <p className="text-sm">{t('ready.upi.checkBody', { id: upiId })}</p>
      </section>
      <UpiMaker card={buildUpiCard(business, upiId, getTranslator(language), language)} brand={brand} printHref="/dashboard/ready/upi/print" />
      <details className="rounded-3xl border border-border bg-card p-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center font-semibold">{t('ready.upi.change')}</summary>
        <div className="mt-3">
          <UpiForm initial={upiId} />
        </div>
      </details>
    </div>
  )
}
