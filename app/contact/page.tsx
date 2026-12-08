import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactDetails, LegalPage } from '@/components/layout/legal-page'
import { siteConfig } from '@/lib/config/site'
import { getTranslator } from '@/lib/i18n'
import { getPublicPageLanguage } from '@/lib/i18n/public-language'

export const metadata: Metadata = { title: 'Contact us', alternates: { canonical: '/contact' } }

/* Contact page in the reader's language. The operator's name, phone and address come from server settings (siteConfig); unset ones are left out. */
export default async function ContactPage() {
  const { locale, signedIn } = await getPublicPageLanguage()
  const t = getTranslator(locale)
  return (
    <LegalPage locale={locale} signedIn={signedIn} title={t('legal.link.contact')} updated={siteConfig.policiesUpdated}>
      <p>{t('contact.intro')}</p>
      <ContactDetails t={t} />

      <h2>{t('contact.paymentTitle')}</h2>
      <p>{t('contact.paymentBody')}</p>

      <h2>{t('contact.otherTitle')}</h2>
      <ul>
        <li>
          <Link href="/refund-policy">{t('legal.link.refund')}</Link>
        </li>
        <li>
          <Link href="/shipping-policy">{t('legal.link.shipping')}</Link>
        </li>
        <li>
          <Link href="/privacy">{t('legal.link.privacy')}</Link> {t('contact.privacyNote')}
        </li>
      </ul>
    </LegalPage>
  )
}
