import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { VisitingCardMaker } from '@/components/ready/visiting-card-maker'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getOpenWebsiteUrl, getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { setupStepPath } from '@/lib/config/setup'
import { stepHref } from '@/lib/profile/journey'
import { buildVisitingCard } from '@/lib/ready/facts'

export const metadata: Metadata = { title: 'Visiting card' }

/** "डिजिटल व्हिजिटिंग कार्ड" (competitor features stage 2): from the shop's saved details only; share or print. */
export default async function VisitingCardPage() {
  const { business, profile } = await requireOnboardedBusiness()
  const [brand, websiteUrl] = await Promise.all([getReadyBrand(), getOpenWebsiteUrl()])
  const t = getTranslator(profile?.preferred_language)
  const language = pictureLanguage(business, profile)
  const { card, missing } = buildVisitingCard(business, websiteUrl, getTranslator(language), language)

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.card.title')} help={t('ready.card.help')} tool="visiting-card" />
      <VisitingCardMaker card={card} brand={brand} printHref="/dashboard/ready/visiting-card/print" />
      {missing.length > 0 ? (
        <section aria-labelledby="card-missing" className="flex flex-col gap-2 rounded-3xl border border-border bg-card p-4">
          <h2 id="card-missing" className="text-sm font-semibold">
            {t('ready.card.missingTitle')}
          </h2>
          <ul className="flex flex-col">
            {missing.map((item) => (
              <li key={item}>
                <Link
                  href={item === 'qr' ? setupStepPath('GOOGLE_PROFILE') : stepHref(item, 'card')}
                  className="flex min-h-11 items-center justify-between gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  {t(`ready.card.missing.${item}`)}
                  <ArrowRight aria-hidden className="size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
