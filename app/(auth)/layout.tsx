import type { ReactNode } from 'react'
import { LanguageSwitch } from '@/components/layout/language-switch'
import { Logo } from '@/components/layout/logo'
import { SkipLink } from '@/components/layout/skip-link'
import { Providers } from '@/components/providers'
import { getMessages, getTranslator } from '@/lib/i18n'
import { getVisitorLanguage } from '@/lib/i18n/visitor'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const locale = await getVisitorLanguage()
  const t = getTranslator(locale)
  return (
    <Providers locale={locale} messages={getMessages(locale)}>
      <div className="flex min-h-dvh flex-col items-center px-4 py-8">
        <SkipLink label={t('common.skipToContent')} />
        <Logo />
        <LanguageSwitch current={locale} label={t('settings.appLanguage')} className="mt-4" />
        <main id="main" tabIndex={-1} className="mt-6 w-full max-w-md outline-none">
          {children}
        </main>
      </div>
    </Providers>
  )
}
