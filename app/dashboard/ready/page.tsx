import type { Metadata } from 'next'
import { ReadyHeader, ReadyTiles } from '@/components/ready/ready-tiles'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getTranslator } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'

export const metadata: Metadata = { title: 'Ready pictures' }

/**
 * "दुकानासाठी तयार चित्रं" (competitor features stage 2; Lite and Pro): rate card, visiting card, greetings and the
 * review message, all made from the shop's own saved details and shared from the owner's phone. No credit is used.
 */
export default async function ReadyPage() {
  const [{ profile }, mode] = await Promise.all([requireOnboardedBusiness(), getModeState()])
  const t = getTranslator(profile?.preferred_language)
  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.title')} help={t('ready.help')} backHref="/dashboard" backLabel={t(mode.mode === 'LITE' ? 'nav.lite.setup' : 'nav.home')} />
      <ReadyTiles t={t} />
    </div>
  )
}
