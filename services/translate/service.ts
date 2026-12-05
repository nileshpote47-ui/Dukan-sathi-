import 'server-only'
import { unstable_cache } from 'next/cache'
import { STOCK_QUERY_MAX } from '@/lib/config/stock'
import { TRANSLATE_CACHE_SECONDS, type TranslateSource } from '@/lib/config/translate'
import { log } from '@/lib/observability/log'
import { detectTextLanguage, textScript } from '@/lib/utils/text-language'
import { AIError } from '@/services/ai/types'
import { getTranslateProvider, getTranslateProviderId } from './provider'

const cachedToEnglish = unstable_cache(
  async (_provider: string, text: string, source: TranslateSource) => getTranslateProvider()!.toEnglish(text, source),
  ['translate-en-v1'],
  { revalidate: TRANSLATE_CACHE_SECONDS },
)

/** Keep only plain English search words: letters, digits, spaces and hyphens, lower case, one space apart. */
export function cleanSearchWords(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, STOCK_QUERY_MAX)
    .trim()
}

/**
 * The only entry point for translation. For a stock-photo search typed in Marathi or Hindi (Devanagari),
 * returns the same words in English; null when the search is already in English, translation is off, or it
 * fails (the caller then searches with the owner's own words). Runs only on the owner's search tap.
 */
export async function searchWordsInEnglish(query: string): Promise<string | null> {
  const text = query.trim()
  if (textScript(text) !== 'devanagari') return null
  const provider = getTranslateProviderId()
  if (!provider) return null
  const language = detectTextLanguage(text)
  const source: TranslateSource = language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'auto'
  const started = Date.now()
  try {
    const english = cleanSearchWords(await cachedToEnglish(provider, text, source))
    return english.length >= 2 ? english : null
  } catch (error) {
    log.warn('[translate] failed', {
      provider,
      code: error instanceof AIError ? error.code : 'unknown',
      reason: error instanceof Error ? error.message : 'unknown',
      ms: Date.now() - started,
    })
    return null
  }
}
