import type { TranslateSource } from '@/lib/config/translate'

/**
 * Translation boundary (owner's request, 2026-12-05). The app depends only on this interface; the vendor lives
 * in services/translate/providers/* and never reaches pages or components.
 */
export interface TranslateProvider {
  readonly id: string
  /** Translate short text (a search) into English. Throws AIError on failure. */
  toEnglish(text: string, source: TranslateSource): Promise<string>
}
