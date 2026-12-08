import type { ReactNode } from 'react'
import { LanguageSwitch } from '@/components/layout/language-switch'
import { LegalFooter } from '@/components/layout/legal-footer'
import { Logo } from '@/components/layout/logo'
import { SkipLink } from '@/components/layout/skip-link'
import type { LanguageCode } from '@/lib/config/languages'
import { siteConfig } from '@/lib/config/site'
import { getTranslator, type MessageKey, type Translate } from '@/lib/i18n'
import { formatDate, intlLocale } from '@/lib/utils/datetime'

interface LegalPageProps {
  locale: LanguageCode
  signedIn: boolean
  title: string
  /** Date the page last changed (YYYY-MM-DD). */
  updated?: string
  /**
   * Policy pages only: their English text is the legal version. Marathi and Hindi readers get these plain-language
   * points on top, with a note that the English text below is the binding one.
   */
  summary?: MessageKey[]
  children: ReactNode
}

/** Layout for the public About, Contact and policy pages, in the reader's language (see `summary`). */
export function LegalPage({ locale, signedIn, title, updated = siteConfig.legalUpdated, summary, children }: LegalPageProps) {
  const t = getTranslator(locale)
  const showSummary = Boolean(summary) && locale !== 'en'
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-6">
      <SkipLink label={t('common.skipToContent')} />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo href={signedIn ? '/dashboard' : '/'} />
        {!signedIn && <LanguageSwitch current={locale} label={t('settings.appLanguage')} />}
      </header>
      <main id="main" tabIndex={-1} className="py-8 outline-none">
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('legal.updated', { date: formatDate(`${updated}T12:00:00+05:30`, intlLocale(locale)) })}</p>
        {showSummary && summary && (
          <section aria-labelledby="legal-summary" className="mt-6 rounded-2xl border border-primary/30 bg-primary-soft/50 p-4 leading-relaxed">
            <h2 id="legal-summary" className="font-display text-xl font-bold">
              {t('legal.summaryTitle')}
            </h2>
            <ul className="mt-2 flex flex-col gap-2">
              {summary.map((key) => (
                <li key={key} className="ml-5 list-disc">
                  {t(key)}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm font-semibold">{t('legal.bindingNote')}</p>
          </section>
        )}
        {showSummary && <h2 className="mt-8 font-display text-xl font-bold">{t('legal.fullText')}</h2>}
        <div
          lang={summary ? 'en' : undefined}
          className="mt-6 flex flex-col gap-4 leading-relaxed [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4"
        >
          {children}
        </div>
      </main>
      <LegalFooter t={t} />
    </div>
  )
}

/** "write to us at <email>" or, before the email is configured, the in-app route (inside the English legal text). */
export function ContactLine() {
  return siteConfig.supportEmail ? (
    <>
      write to <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>
    </>
  ) : (
    <>contact the Dukaan Sathi team (support email coming soon)</>
  )
}

/** Who runs Dukaan Sathi and how to reach them. Only the details that are configured are shown. */
export function ContactDetails({ t }: { t: Translate }) {
  const { supportEmail, supportPhone, legalName, businessAddress } = siteConfig
  return (
    <dl className="grid gap-y-1 rounded-2xl border border-border p-4 sm:grid-cols-[auto_1fr] sm:gap-x-6 sm:gap-y-3 [&_dd]:mb-2 sm:[&_dd]:mb-0 [&_dt]:font-semibold">
      <dt>{t('contact.service')}</dt>
      <dd>{siteConfig.name}</dd>
      {legalName && (
        <>
          <dt>{t('contact.operatedBy')}</dt>
          <dd>{legalName}</dd>
        </>
      )}
      <dt>{t('contact.email')}</dt>
      <dd>{supportEmail ? <a href={`mailto:${supportEmail}`}>{supportEmail}</a> : t('common.comingSoon')}</dd>
      {supportPhone && (
        <>
          <dt>{t('contact.phone')}</dt>
          <dd>
            <a href={`tel:${supportPhone.replace(/[^\d+]/g, '')}`}>{supportPhone}</a>
          </dd>
        </>
      )}
      {businessAddress && (
        <>
          <dt>{t('contact.address')}</dt>
          <dd className="whitespace-pre-line">{businessAddress}</dd>
        </>
      )}
    </dl>
  )
}
