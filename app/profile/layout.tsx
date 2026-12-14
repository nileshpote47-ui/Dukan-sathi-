import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from '@/components/layout/logo'
import { OfflineBar } from '@/components/layout/offline-bar'
import { SkipLink } from '@/components/layout/skip-link'
import { Providers } from '@/components/providers'
import { buttonVariants } from '@/components/ui/button'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import { getTranslator } from '@/lib/i18n'
import { journeyLocale } from '@/lib/profile/locale'

/**
 * "माझ्या दुकानाची माहिती" (Phase 10, Stage C): a quiet full-screen journey, one question per screen, outside the
 * dashboard (no tabs). Once the required answers are in, "बंद करा" leads to the app; the rest can wait.
 */
export default async function ProfileLayout({ children }: { children: ReactNode }) {
  await requireUser()
  const [business, locale] = await Promise.all([getBusiness(), journeyLocale()])
  const t = getTranslator(locale)
  return (
    <Providers locale={locale}>
      <div className="flex min-h-dvh flex-col px-4 pt-4">
        <SkipLink label={t('common.skipToContent')} />
        <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-3">
          <Logo href={business?.onboarding_completed_at ? '/dashboard' : undefined} />
          {business?.onboarding_completed_at && (
            <Link href="/dashboard" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
              {t('profile.close')}
            </Link>
          )}
        </header>
        <main id="main" tabIndex={-1} className="mx-auto mt-4 flex w-full max-w-xl flex-1 flex-col outline-none">
          {children}
        </main>
      </div>
      <OfflineBar />
    </Providers>
  )
}
