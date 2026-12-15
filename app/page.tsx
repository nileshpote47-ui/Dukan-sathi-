import { CheckCircle2, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalFooter } from '@/components/layout/legal-footer'
import { LanguageSwitch } from '@/components/layout/language-switch'
import { Logo } from '@/components/layout/logo'
import { SkipLink } from '@/components/layout/skip-link'
import { buttonVariants } from '@/components/ui/button'
import { PROMISE_PATH } from '@/lib/config/promise'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { getVisitorLanguage } from '@/lib/i18n/visitor'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const POINTS: MessageKey[] = ['landing.point1', 'landing.point2', 'landing.point3']

/** Public home page in the visitor's chosen language; signed-in users are sent on by the links (proxy redirects /login). */
export default async function HomePage() {
  const locale = await getVisitorLanguage()
  const t = getTranslator(locale)
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-6">
      <SkipLink label={t('common.skipToContent')} />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageSwitch current={locale} label={t('settings.appLanguage')} />
          <Link href="/login" className={buttonVariants({ variant: 'ghost' })}>
            {t('auth.loginLink')}
          </Link>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex flex-1 flex-col justify-center py-12 outline-none">
        <p className="self-start rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">{t('app.tagline')}</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">{t('landing.headline')}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{t('landing.subhead')}</p>

        <ul className="mt-8 flex flex-col gap-3">
          {POINTS.map((key) => (
            <li key={key} className="flex items-center gap-3">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <CheckCircle2 className="size-5" />
              </span>
              {t(key)}
            </li>
          ))}
        </ul>

        <Link
          href={PROMISE_PATH}
          className="mt-6 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-primary underline-offset-4 hover:underline"
        >
          <ShieldCheck aria-hidden className="size-5 shrink-0" />
          {t('promise.landing')}
        </Link>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/signup" className={buttonVariants({ size: 'lg', variant: 'accent' })}>
            {t('landing.cta')}
          </Link>
          <Link href="/login" className={buttonVariants({ size: 'lg', variant: 'secondary' })}>
            {t('landing.login')}
          </Link>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">{t('landing.note')}</p>
      </main>
      <LegalFooter t={t} />
    </div>
  )
}
