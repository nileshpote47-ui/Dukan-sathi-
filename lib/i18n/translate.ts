import type { MessageKey, Messages } from './messages/en'

/*
 * The translator without any dictionary (competitor features stage 13: app speed).
 * Browser code imports only this file, so the three dictionaries (about 160 KB zipped) never go into the
 * browser's JavaScript; the page's own language arrives once from the server (`I18nProvider`).
 */

export type TranslationValues = Record<string, string | number>
export type Translate = (key: MessageKey, values?: TranslationValues) => string

export function interpolate(template: string, values?: TranslationValues): string {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match))
}

export function createTranslator(messages: Messages): Translate {
  return (key, values) => interpolate(messages[key], values)
}
