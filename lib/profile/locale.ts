import 'server-only'
import { getBusiness, getProfile } from '@/lib/auth/dal'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { getVisitorLanguage } from '@/lib/i18n/visitor'

/**
 * The app language for the profile journey: the owner's saved choice, else what they picked on the public pages
 * (new profiles start as English, so English counts as a choice only once the language step was answered).
 */
export async function journeyLocale(): Promise<LanguageCode> {
  const [profile, business] = await Promise.all([getProfile(), getBusiness()])
  const saved = profile?.preferred_language
  const chosen = Boolean(business?.content_language || business?.onboarding_completed_at)
  if (saved && isLanguageCode(saved) && (chosen || saved !== DEFAULT_LANGUAGE)) return saved
  return getVisitorLanguage()
}
