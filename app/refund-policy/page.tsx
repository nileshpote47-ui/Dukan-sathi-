import type { Metadata } from 'next'
import { ContactLine, LegalPage } from '@/components/layout/legal-page'
import { getTranslator } from '@/lib/i18n'
import { getPublicPageLanguage } from '@/lib/i18n/public-language'
import { siteConfig } from '@/lib/config/site'

export const metadata: Metadata = { title: 'Cancellation & Refund Policy', alternates: { canonical: '/refund-policy' } }

/*
 * Cancellation and refunds (plain language). Matches the Terms: cancelling stops the next renewal; the paid month (or
 * year, competitor features stage 35) stays active. One-time payments (owner's decision 2026-12-13): not refunded once the service has started; full refund for a
 * double charge or when we could not start it.
 */
export default async function RefundPolicyPage() {
  const { locale, signedIn } = await getPublicPageLanguage()
  return (
    <LegalPage locale={locale} signedIn={signedIn} title={getTranslator(locale)('legal.link.refund')} updated={siteConfig.policiesUpdated} summary={['legal.refund.s1', 'legal.refund.s2', 'legal.refund.s3', 'legal.refund.s6', 'legal.refund.s4', 'legal.refund.s5']}>
      <p>
        Dukaan Sathi has a free plan and paid plans, paid every month or once a year. Paid plans are subscriptions paid
        in Indian rupees through Razorpay. There are also two one-time payments: the Automatic setup (it includes the first year of your shop
        website) and the yearly payment for each next website year. Prices are shown on the <a href="/pricing">pricing
        page</a> and in the app before you pay.
      </p>

      <h2>Cancelling</h2>
      <ul>
        <li>You can cancel at any time in the app: open Billing and tap &quot;Cancel subscription&quot;. There is no cancellation fee.</li>
        <li>Cancelling stops the next renewal, so you are not charged again. Your paid plan stays active until the end of the month (or, for a yearly plan, the year) you have already paid for; then your account moves to the free plan.</li>
        <li>Your posts and other content stay in your account after you cancel.</li>
      </ul>

      <h2>Refunds</h2>
      <ul>
        <li>
          A monthly payment is not refunded after that month has started, in full or in part, because the plan and its
          monthly allowances become available as soon as you pay.
        </li>
        <li>
          A yearly payment is not refunded after that year has started, in full or in part. A yearly plan still gives its
          allowances month by month: they reset on the 1st of every month (India time), like a monthly plan.
        </li>
        <li>
          We refund the full amount if you were charged twice for the same month or year, charged after your cancellation took
          effect, or charged while your plan did not start. Write to us within 30 days of the payment (see below).
        </li>
        <li>
          Approved refunds are sent through Razorpay to the same payment method you used (UPI, card, net banking or
          wallet) within 5–7 working days. Your bank may take a few more days to show it.
        </li>
        <li>If a payment fails but money was deducted, your bank or Razorpay usually returns it automatically within 5–7 working days. If it does not, write to us.</li>
      </ul>

      <h2>One-time payments (setup and website year)</h2>
      <ul>
        <li>
          The setup payment is not refunded once the setup has started. It starts as soon as you pay: the Automatic
          setup opens in your app at once.
        </li>
        <li>
          A website year is not refunded once that year has started. The first year starts on the day your website
          first goes public; a renewal year starts when the year before it ends.
        </li>
        <li>
          We refund the full amount if you were charged twice for the same thing, or if we could not start the setup or
          put your website up. Write to us within 30 days of the payment (see below). Refunds are sent the same way as
          above.
        </li>
      </ul>

      <h2>Price changes</h2>
      <p>If we change a price, we tell you in the app first. The new price applies only from your next renewal.</p>

      <h2>Contact</h2>
      <p>
        For a cancellation or refund question, <ContactLine /> with the email address of your account and the Razorpay
        payment ID. See also the <a href="/contact">Contact us</a> page.
      </p>
    </LegalPage>
  )
}
