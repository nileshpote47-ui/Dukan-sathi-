import type { TranslateSource } from '@/lib/config/translate'
import { AIError } from '@/services/ai/types'
import type { TranslateProvider } from '../types'

/** Deterministic translator for automated tests (TRANSLATE_PROVIDER=mock). No network. "अयशस्वी" ("failed") fails. */
const WORDS: Record<string, string> = {
  'दिवाळी दिवे': 'Diwali lamps',
  'खरेदी पिशव्या': 'Shopping bags',
  'काजू': 'Cashew nuts',
  'मिठाई': 'Sweets',
  'दुकान': 'Shop',
}

export class MockTranslateProvider implements TranslateProvider {
  readonly id = 'mock'

  async toEnglish(text: string, _source: TranslateSource): Promise<string> {
    void _source
    if (text.includes('अयशस्वी')) throw new AIError('unavailable', 'Mock translate failure')
    return WORDS[text.trim()] ?? 'Indian shop'
  }
}
