'use client'

import type { ReactNode } from 'react'
import { ToastProvider } from '@/components/ui/toast'
import { I18nProvider, useI18n } from '@/lib/i18n/provider'

/**
 * Client-side providers. Each layout passes the language for its user; the words themselves load as one
 * cached file per language (`I18nProvider`), not inside every page (competitor features stage 13).
 */
export function Providers({ locale, children }: { locale: string; children: ReactNode }) {
  return (
    <I18nProvider locale={locale}>
      <LocalizedToasts>
        {/* lang lets screen readers pronounce Marathi/Hindi correctly. */}
        <div lang={locale} className="contents">
          {children}
        </div>
      </LocalizedToasts>
    </I18nProvider>
  )
}

function LocalizedToasts({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  return <ToastProvider closeLabel={t('common.close')}>{children}</ToastProvider>
}
