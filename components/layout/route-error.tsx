'use client'

import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/states'
import { ERROR_WORDS_EN } from '@/lib/i18n/error-words'
import { useOptionalI18n } from '@/lib/i18n/provider'
import { interpolate, type Translate } from '@/lib/i18n/translate'
import { useOnline } from '@/lib/net/online'

/**
 * Shared body for error.tsx boundaries. Inside the app's providers (e.g. the dashboard) it speaks the
 * owner's language; the root boundaries render outside them and use the few English words in
 * `ERROR_WORDS_EN` (never the whole dictionary, which would slow every page). The raw error is never shown: in production
 * Next.js replaces it with a digest, shown here as a support reference that matches the
 * "[unhandled] server error" line in the server logs (instrumentation.ts).
 * "Try again" uses retry(), which fetches the page again (reset() would only re-render).
 * With no net (competitor features stage 15) it says that instead: the page did not fail, the phone is offline.
 */
export function RouteError({ error, retry, reset }: { error: unknown; retry?: () => void; reset?: () => void }) {
  const i18n = useOptionalI18n()
  const t: Translate = i18n?.t ?? ((key, values) => interpolate(ERROR_WORDS_EN[key as keyof typeof ERROR_WORDS_EN] ?? '', values))
  const digest = typeof error === 'object' && error !== null && 'digest' in error ? String(error.digest) : null
  const online = useOnline()

  return (
    <ErrorState
      title={t('errors.pageTitle')}
      body={
        <>
          {online ? t('errors.pageBody') : t('errors.offline')}
          {digest && online ? <span className="mt-2 block text-xs">{t('errors.reference', { code: digest })}</span> : null}
        </>
      }
      action={<Button onClick={() => (retry ?? reset)?.()}>{t('common.tryAgain')}</Button>}
    />
  )
}
