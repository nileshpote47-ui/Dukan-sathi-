import type { Metadata } from 'next'
import { ContactLine, LegalPage } from '@/components/layout/legal-page'
import { getTranslator } from '@/lib/i18n'
import { getPublicPageLanguage } from '@/lib/i18n/public-language'
import { publicSiteUrl, siteConfig } from '@/lib/config/site'

export const metadata: Metadata = { title: 'Shipping & Delivery Policy', alternates: { canonical: '/shipping-policy' } }

/* Delivery of an online service: nothing is shipped; a paid plan starts in the account when the payment is confirmed. */
export default async function ShippingPolicyPage() {
  const { locale, signedIn } = await getPublicPageLanguage()
  const site = publicSiteUrl().replace(/^https?:\/\//, '')
  return (
    <LegalPage locale={locale} signedIn={signedIn} title={getTranslator(locale)('legal.link.shipping')} updated={siteConfig.policiesUpdated} summary={['legal.shipping.s1', 'legal.shipping.s2', 'legal.shipping.s3']}>
      <h2>No physical shipping</h2>
      <p>
        Dukaan Sathi is an online service. We do not sell or ship any physical goods, so there is no shipping address and
        no shipping charge.
      </p>

      <h2>How the service is delivered</h2>
      <ul>
        <li>You use Dukaan Sathi in your web browser at {site}, on your phone or computer, after signing in.</li>
        <li>When you pay for a plan, it starts in your account automatically as soon as Razorpay confirms the payment, usually within a few minutes. The app shows your current plan on the Billing page.</li>
        <li>The posts, posters and reel videos you make are saved in your account. You can download them or publish them to the social accounts you connect.</li>
      </ul>

      <h2>If your plan does not start</h2>
      <p>
        If you paid and your plan is not active within 24 hours, <ContactLine /> with the email address of your account
        and the Razorpay payment ID. If the plan cannot be started, you get a full refund as described in the{' '}
        <a href="/refund-policy">Cancellation &amp; Refund Policy</a>.
      </p>
    </LegalPage>
  )
}
