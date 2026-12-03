import type { Metadata } from 'next'
import { ContactDetails, LegalPage } from '@/components/layout/legal-page'
import { siteConfig } from '@/lib/config/site'

export const metadata: Metadata = { title: 'Contact us', alternates: { canonical: '/contact' } }

/* Contact page. The operator's name, phone and address come from server settings (siteConfig); unset ones are left out. */
export default function ContactPage() {
  return (
    <LegalPage title="Contact us" updated={siteConfig.policiesUpdated}>
      <p>Questions about your account, your plan or a payment? Write to us and we will help you.</p>
      <ContactDetails />

      <h2>For payment questions</h2>
      <p>
        Please send the email address of your Dukaan Sathi account and the Razorpay payment ID (it starts with{' '}
        <code>pay_</code> and is in the payment message from Razorpay). It helps us find your payment quickly.
      </p>

      <h2>Other pages</h2>
      <ul>
        <li>
          <a href="/refund-policy">Cancellation &amp; Refund Policy</a>
        </li>
        <li>
          <a href="/shipping-policy">Shipping &amp; Delivery Policy</a>
        </li>
        <li>
          <a href="/privacy">Privacy Policy</a> (including how to delete your account)
        </li>
      </ul>
    </LegalPage>
  )
}
