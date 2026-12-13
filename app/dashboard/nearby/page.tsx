import { Clock } from 'lucide-react'
import type { Metadata } from 'next'
import { ComparePanel, FindShop } from '@/components/nearby/nearby-panels'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getNearbyMonth } from '@/lib/data/nearby'
import { getTranslator } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'
import { shopSearchWords } from '@/lib/nearby/compare'
import { nearbyAvailable } from '@/lib/services/nearby'

export const metadata: Metadata = { title: 'Compare with nearby shops' }

/**
 * "जवळच्या दुकानांशी तुलना" (competitor features stage 8; Lite and Pro, every plan, no credits; owner's decisions
 * 2026-12-13): the owner finds their own shop on Google once, then once a month sees its Google stars and reviews next
 * to the same kind of shops within 2 km (5 km when fewer than 3 are found). Nothing but the chosen place ID is stored.
 */
export default async function NearbyPage() {
  const [{ business, profile }, mode] = await Promise.all([requireOnboardedBusiness(), getModeState()])
  const t = getTranslator(profile?.preferred_language)
  const header = (
    <ReadyHeader
      t={t}
      title={t('nav.nearby')}
      help={t('nearby.subtitle')}
      backHref="/dashboard/my-dukaan"
      backLabel={t(mode.mode === 'LITE' ? 'nav.lite.shop' : 'nav.myDukaan')}
    />
  )

  if (!nearbyAvailable()) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <p role="status" className="flex items-start gap-2 rounded-2xl border border-border bg-card p-4 font-medium">
          <Clock aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
          {t('nearby.off')}
        </p>
      </div>
    )
  }

  if (!business.google_place_id) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <FindShop words={shopSearchWords(business)} />
      </div>
    )
  }

  const month = await getNearbyMonth()
  return (
    <div className="flex flex-col gap-5">
      {header}
      <ComparePanel comparedAt={month.comparedAt} nextAt={month.nextAt} />
    </div>
  )
}
