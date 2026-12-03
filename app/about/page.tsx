import type { Metadata } from 'next'
import { LegalPage } from '@/components/layout/legal-page'
import { LANGUAGES } from '@/lib/config/languages'
import { siteConfig } from '@/lib/config/site'

export const metadata: Metadata = { title: 'About us', alternates: { canonical: '/about' } }

/* About Dukaan Sathi: what it does and who runs it (operator name from server settings, when set). */
export default function AboutPage() {
  const languages = LANGUAGES.map((language) => language.label).join(', ')
  return (
    <LegalPage title="About us" updated={siteConfig.policiesUpdated}>
      <p>
        {siteConfig.name} is a marketing assistant for small local shops in rural and semi-urban India: kirana stores,
        agri shops, medical stores, salons, mobile shops and more. Most shop owners have no time or training for digital
        marketing. Dukaan Sathi helps them reach customers from their phone.
      </p>

      <h2>What you can do with Dukaan Sathi</h2>
      <ul>
        <li>Write posts, offers, festival greetings and WhatsApp messages with the help of AI, in {languages}.</li>
        <li>Make posters and short reel videos with your own text, photos and voice.</li>
        <li>Publish or schedule them to the Facebook, Instagram and other accounts you connect, and see a calendar of what is planned.</li>
      </ul>
      <p>Nothing is published without your action or your approval.</p>

      <h2>Plans</h2>
      <p>
        You can start with the free plan. Paid monthly plans add more posts, pictures, reel videos and accounts; see the{' '}
        <a href="/pricing">pricing page</a>.
      </p>

      <h2>Who we are</h2>
      <p>
        {siteConfig.legalName ? `Dukaan Sathi is built and run in India by ${siteConfig.legalName}.` : 'Dukaan Sathi is built and run in India.'} Questions or
        ideas? See the <a href="/contact">Contact us</a> page.
      </p>
    </LegalPage>
  )
}
