import 'server-only'
import { getCurrentUser, getProfile } from '@/lib/auth/dal'
import { isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { getVisitorLanguage } from './visitor'

/** Language of a public page: the signed-in owner's app language, else the visitor's choice (English if none). */
export async function getPublicPageLanguage(): Promise<{ locale: LanguageCode; signedIn: boolean }> {
  const user = await getCurrentUser()
  if (user) {
    const language = (await getProfile())?.preferred_language
    if (language && isLanguageCode(language)) return { locale: language, signedIn: true }
  }
  return { locale: await getVisitorLanguage(), signedIn: Boolean(user) }
}
