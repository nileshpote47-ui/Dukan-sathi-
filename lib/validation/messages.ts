import type { MessageKey, TranslationValues } from '@/lib/i18n'

/*
 * Validation messages are translation keys (plus values) encoded as JSON, so the same schema works on the
 * server and shows translated errors in the UI. No zod here: browser screens that only show an error import
 * this file and stay small (competitor features stage 13: app speed).
 */
export const msg = (key: MessageKey, values?: TranslationValues) => JSON.stringify({ key, values })

export function decodeMessage(message: string | undefined): { key: MessageKey; values?: TranslationValues } {
  try {
    const parsed = JSON.parse(message ?? '')
    if (parsed && typeof parsed.key === 'string') return parsed
  } catch {
    // fall through
  }
  return { key: 'errors.generic' }
}
