import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { en, type MessageKey, type Messages } from './messages/en'
import { hi } from './messages/hi'
import { mr } from './messages/mr'
import { createTranslator, type Translate } from './translate'

export type { MessageKey, Messages }
export { createTranslator, interpolate, type Translate, type TranslationValues } from './translate'

const dictionaries: Record<LanguageCode, Partial<Messages>> = { en, mr, hi }

/** Full dictionary for a language: its own strings, with English for anything missing. */
export function getMessages(locale: string | null | undefined): Messages {
  const code = locale && isLanguageCode(locale) ? locale : DEFAULT_LANGUAGE
  return { ...en, ...dictionaries[code] }
}

export function getTranslator(locale: string | null | undefined): Translate {
  return createTranslator(getMessages(locale))
}
