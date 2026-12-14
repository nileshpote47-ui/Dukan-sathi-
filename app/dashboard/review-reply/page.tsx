import type { Metadata } from 'next'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { ReviewReplyForm } from '@/components/review-reply/review-reply-form'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { GOOGLE_MAPS_LINK_HOSTS } from '@/lib/config/setup'
import { getBillingOverview } from '@/lib/data/billing'
import { getTranslator } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'
import { googleLink } from '@/lib/validation/setup'
import { isAIConfigured } from '@/services/ai/provider'

export const metadata: Metadata = { title: 'Reply to a Google review' }

/**
 * "Google review ला उत्तर" (competitor features stage 10, owner's choice 2026-12-13; Lite and Pro, every plan): the
 * owner pastes one customer review, taps "उत्तर लिहा" (one AI writing credit), checks the reply and posts it on Google
 * themselves. The review and the reply are never stored on the server; the review box is kept only in the owner's
 * open tab while they work (competitor features stage 15: net drops).
 */
export default async function ReviewReplyPage() {
  const [{ business, profile }, mode, billing] = await Promise.all([requireOnboardedBusiness(), getModeState(), getBillingOverview()])
  const t = getTranslator(profile?.preferred_language)
  const language: LanguageCode =
    [business.content_language, profile?.preferred_language].find((code): code is LanguageCode => Boolean(code && isLanguageCode(code))) ?? DEFAULT_LANGUAGE
  const aiUsage = billing.usage.find((row) => row.feature_key === 'ai_text_generation')
  const mapsLink = business.google_business_url ? googleLink(business.google_business_url, GOOGLE_MAPS_LINK_HOSTS) : null

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader
        t={t}
        title={t('reviewReply.title')}
        help={t('reviewReply.help')}
        backHref="/dashboard/my-dukaan"
        backLabel={t(mode.mode === 'LITE' ? 'nav.lite.shop' : 'nav.myDukaan')}
      />
      <ReviewReplyForm draftScope={business.id} language={language} aiReady={isAIConfigured()} outOfUses={aiUsage ? aiUsage.remaining <= 0 : false} mapsLink={mapsLink} />
    </div>
  )
}
