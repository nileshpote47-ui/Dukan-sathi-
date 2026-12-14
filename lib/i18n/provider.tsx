'use client'

import { createContext, use, useMemo, type ReactNode } from 'react'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import type { Messages } from './messages/en'
import { createTranslator, type Translate } from './translate'

const I18nContext = createContext<{ locale: string; t: Translate } | null>(null)

/*
 * App speed (competitor features stage 13): each language is its own JavaScript file. The phone downloads only
 * the owner's language, once, and keeps it (the file name changes only when the words change), instead of
 * receiving every word inside every page. Marathi and Hindi are complete (unit test), so no English is needed.
 */
const LOADERS: Record<LanguageCode, () => Promise<Messages>> = {
  en: () => import('./messages/en').then((m) => m.en),
  mr: () => import('./messages/mr').then((m) => m.mr as Messages),
  hi: () => import('./messages/hi').then((m) => m.hi as Messages),
}

type TrackedPromise = Promise<Messages> & { status?: string; value?: Messages }
const loading = new Map<LanguageCode, TrackedPromise>()

/** The words for a language, loaded once per page session (a failed download is tried again next time). */
export function loadMessages(locale: string): Promise<Messages> {
  const code = isLanguageCode(locale) ? locale : DEFAULT_LANGUAGE
  let promise = loading.get(code)
  if (!promise) {
    const started: TrackedPromise = LOADERS[code]()
    // Once loaded, React reads the words without waiting again (the `status`/`value` fields `use()` checks).
    started.then(
      (value) => {
        started.status = 'fulfilled'
        started.value = value
      },
      () => loading.delete(code),
    )
    loading.set(code, started)
    promise = started
  }
  return promise
}

/** Makes translations available to client components. Server components use getTranslator(). */
export function I18nProvider({ locale, children }: { locale: string; children: ReactNode }) {
  const messages = use(loadMessages(locale))
  const value = useMemo(() => ({ locale, t: createTranslator(messages) }), [locale, messages])
  return <I18nContext value={value}>{children}</I18nContext>
}

export function useI18n() {
  const value = use(I18nContext)
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>')
  return value
}

/** The translator when there is one; error boundaries outside the providers get null. */
export function useOptionalI18n() {
  return use(I18nContext)
}
