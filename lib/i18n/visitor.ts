import 'server-only'
import { cookies } from 'next/headers'
import { DEFAULT_LANGUAGE, isLanguageCode, VISITOR_LANGUAGE_COOKIE, type LanguageCode } from '@/lib/config/languages'

/** Language a signed-out visitor picked on the public pages (English if none). */
export async function getVisitorLanguage(): Promise<LanguageCode> {
  const value = (await cookies()).get(VISITOR_LANGUAGE_COOKIE)?.value
  return value && isLanguageCode(value) ? value : DEFAULT_LANGUAGE
}
