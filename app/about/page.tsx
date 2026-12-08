import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage } from '@/components/layout/legal-page'
import { LANGUAGES } from '@/lib/config/languages'
import { siteConfig } from '@/lib/config/site'
import { getTranslator } from '@/lib/i18n'
import { getPublicPageLanguage } from '@/lib/i18n/public-language'

export const metadata: Metadata = { title: 'About us', alternates: { canonical: '/about' } }

/* About Dukaan Sathi: what it does and who runs it (operator name from server settings, when set), in the reader's language. */
export default async function AboutPage() {
  const { locale, signedIn } = await getPublicPageLanguage()
  const t = getTranslator(locale)
  const languages = LANGUAGES.map((language) => (locale === 'en' ? language.label : language.nativeLabel)).join(', ')
  return (
    <LegalPage locale={locale} signedIn={signedIn} title={t('legal.link.about')} updated={siteConfig.policiesUpdated}>
      <p>{t('about.intro', { name: siteConfig.name })}</p>

      <h2>{t('about.whatTitle')}</h2>
      <ul>
        <li>{t('about.what1', { languages })}</li>
        <li>{t('about.what2')}</li>
        <li>{t('about.what3')}</li>
      </ul>
      <p>{t('about.approval')}</p>

      <h2>{t('about.plansTitle')}</h2>
      <p>{t('about.plansBody')}</p>
      <p>
        <Link href="/pricing">{t('about.plansLink')}</Link>
      </p>

      <h2>{t('about.whoTitle')}</h2>
      <p>{siteConfig.legalName ? t('about.whoNamed', { legalName: siteConfig.legalName }) : t('about.who')}</p>
      <p>
        <Link href="/contact">{t('about.contactLink')}</Link>
      </p>
    </LegalPage>
  )
}
