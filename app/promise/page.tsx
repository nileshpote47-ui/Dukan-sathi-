import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage } from '@/components/layout/legal-page'
import { PROMISE_PATH, PROMISE_SECTIONS } from '@/lib/config/promise'
import { siteConfig } from '@/lib/config/site'
import { getTranslator } from '@/lib/i18n'
import { getPublicPageLanguage } from '@/lib/i18n/public-language'

export const metadata: Metadata = { title: 'Our promise', alternates: { canonical: PROMISE_PATH } }

/**
 * "आमची हमी" (competitor features stage 27, owner's report 2026-12-15, feature 33): the shop's customers and money stay
 * the shop's, no commission, no messages from our own number, nothing goes out without the owner, leave any time. A
 * public page in the reader's language, linked from the footer of every public page, the landing page and "माझे ग्राहक".
 */
export default async function PromisePage() {
  const { locale, signedIn } = await getPublicPageLanguage()
  const t = getTranslator(locale)
  return (
    <LegalPage locale={locale} signedIn={signedIn} title={t('legal.link.promise')} updated={siteConfig.promiseUpdated}>
      <p>{t('promise.intro', { name: siteConfig.name })}</p>
      {PROMISE_SECTIONS.map((section) => (
        <section key={section.title}>
          <h2>{t(section.title)}</h2>
          <ul>
            {section.lines.map((line) => (
              <li key={line}>{t(line, { name: siteConfig.name })}</li>
            ))}
          </ul>
        </section>
      ))}
      <p>
        <Link href="/pricing">{t('legal.link.pricing')}</Link>
        {' · '}
        <Link href="/privacy">{t('legal.link.privacy')}</Link>
        {' · '}
        <Link href="/refund-policy">{t('legal.link.refund')}</Link>
      </p>
    </LegalPage>
  )
}
