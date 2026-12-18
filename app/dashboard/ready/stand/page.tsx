import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { StandMaker } from '@/components/ready/stand-maker'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { readyToolPath } from '@/lib/config/ready'
import { GOOGLE_REVIEW_LINK_HOSTS, setupStepPath } from '@/lib/config/setup'
import { getJoinPageUrl } from '@/lib/data/join'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getSetupState } from '@/lib/data/setup'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { stepHref } from '@/lib/profile/journey'
import { buildQrStand, type StandKind } from '@/lib/ready/stand'
import { cn } from '@/lib/utils/cn'
import { googleLink } from '@/lib/validation/setup'

export const metadata: Metadata = { title: 'QR stand' }

/** Where each missing detail is saved: the UPI ID on the UPI page, the review link in setup, the number in the profile. */
const ADD_HREFS: Record<StandKind, string> = {
  pay: readyToolPath('upi'),
  review: setupStepPath('REVIEW_QR'),
  join: stepHref('contact', 'stand'),
}

/**
 * "QR स्टँड" (competitor features stage 24, from the owner's report 2026-12-15, feature 3; Lite and Pro, every plan):
 * the shop's UPI, Google review and "ऑफरसाठी जोडा" QR codes together on one A4 sheet for the counter, only from what
 * the shop saved. Drawn in the owner's browser; nothing is generated, stored or sent; no credit is used.
 */
export default async function QrStandPage() {
  const [{ business, profile }, state, joinUrl] = await Promise.all([requireOnboardedBusiness(), getSetupState(), getJoinPageUrl()])
  const t = getTranslator(profile?.preferred_language)
  const language = pictureLanguage(business, profile)
  const reviewLink = state?.setup?.google_review_url ? googleLink(state.setup.google_review_url, GOOGLE_REVIEW_LINK_HOSTS) : null
  // Competitor features stage 33: the join QR opens the shop's join page (customers add themselves).
  const stand = buildQrStand(business, reviewLink, getTranslator(language), language, joinUrl)
  const brand = stand.blocks.length > 0 ? await getReadyBrand() : null

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.stand.title')} help={t('ready.stand.help')} tool="stand" />
      {brand ? (
        <StandMaker stand={stand} brand={brand} />
      ) : (
        <p data-testid="stand-none" className="rounded-2xl border border-border bg-card p-4 font-semibold">
          {t('ready.stand.none')}
        </p>
      )}

      {stand.missing.length > 0 && (
        <section aria-labelledby="stand-missing" data-testid="stand-missing" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
          <h2 id="stand-missing" className="font-display text-lg font-bold">
            {t(stand.blocks.length > 0 ? 'ready.stand.missing.title' : 'ready.stand.missing.firstTitle')}
          </h2>
          <ul className="flex flex-col gap-2">
            {stand.missing.map((kind) => (
              <li key={kind}>
                <Link href={ADD_HREFS[kind]} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full justify-between rounded-2xl')}>
                  {t(`ready.stand.missing.${kind}` as MessageKey)}
                  <ArrowRight aria-hidden className="size-5 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
