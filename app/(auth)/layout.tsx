import type { ReactNode } from 'react'
import { LanguageSwitch } from '@/components/layout/language-switch'
import { Logo } from '@/components/layout/logo'
import { Providers } from '@/components/providers'
import { getMessages, getTranslator } from '@/lib/i18n'
import { getVisitorLanguage } from '@/lib/i18n/visitor'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const locale = await getVisitorLanguage()
  return (
    <Providers locale={locale} messages={getMessages(locale)}>
      <div className="flex min-h-dvh flex-col items-center px-4 py-8">
        <Logo />
        <LanguageSwitch current={locale} label={getTranslator(locale)('settings.appLanguage')} className="mt-4" />
        <main className="mt-6 w-full max-w-md">{children}</main>
      </div>
    </Providers>
  )
}
