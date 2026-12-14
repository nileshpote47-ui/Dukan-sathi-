import type { ContentType } from '@/lib/config/content'
import type { MessageKey } from '@/lib/i18n'
import type { OutputField } from '@/services/ai/types'

/**
 * Type-specific labels that exist (`aiField.<TYPE>.<field>`). Listed here so browser code does not need the
 * whole dictionary; `tests/unit/competitor-stage-13.test.ts` checks it matches the English words.
 */
export const AI_FIELD_SPECIFIC_KEYS: ReadonlySet<string> = new Set([
  'aiField.CAROUSEL.headline',
  'aiField.CAROUSEL.primary_text',
  'aiField.FESTIVAL.headline',
  'aiField.FESTIVAL.primary_text',
  'aiField.OFFER.primary_text',
  'aiField.OFFER.short_text',
  'aiField.POST.primary_text',
  'aiField.POSTER.primary_text',
  'aiField.POSTER.short_text',
  'aiField.WHATSAPP.headline',
  'aiField.WHATSAPP.primary_text',
])

/** Label key for an AI output field: type-specific when defined (e.g. WhatsApp "Opening"), else generic. */
export function aiFieldLabelKey(type: ContentType, field: OutputField): MessageKey {
  const specific = `aiField.${type}.${field}`
  return (AI_FIELD_SPECIFIC_KEYS.has(specific) ? specific : `aiField.${field}`) as MessageKey
}
