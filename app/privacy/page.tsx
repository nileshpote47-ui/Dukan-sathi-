import type { Metadata } from 'next'
import { ContactLine, LegalPage } from '@/components/layout/legal-page'
import { getTranslator } from '@/lib/i18n'
import { getPublicPageLanguage } from '@/lib/i18n/public-language'

export const metadata: Metadata = { title: 'Privacy Policy', alternates: { canonical: '/privacy' } }

/*
 * Privacy Policy. Describes only what the app really does (keep it in sync with the code and the providers
 * listed in docs/DEPLOYMENT.md). Required for Google OAuth verification and Meta App Review.
 */
export default async function PrivacyPage() {
  const { locale, signedIn } = await getPublicPageLanguage()
  return (
    <LegalPage locale={locale} signedIn={signedIn} title={getTranslator(locale)('legal.link.privacy')} summary={['legal.privacy.s1', 'legal.privacy.s2', 'legal.privacy.s3', 'legal.privacy.s4', 'legal.privacy.s5', 'legal.privacy.s6']}>
      <p>
        Dukaan Sathi is a marketing assistant for small shops in India. This policy explains what information the app
        collects, why, who processes it, and how you can see, change or delete it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Account: your name, email address, phone number (if you add it) and preferred language.</li>
        <li>
          Your business: shop name, category, address, contact details, opening hours and marketing preferences you enter,
          and the local fairs and festivals you note (only their name and days).
        </li>
        <li>Content you create: posts, offers, prices, reel scripts, voiceover lines, posters, pictures and voiceovers.</li>
        <li>Connected accounts: the name and id of the Facebook Page, Instagram, WhatsApp, YouTube or Google Business Profile you connect, and the access tokens the platform gives us (stored encrypted).</li>
        <li>Publishing: what was posted where and when, the result, and post statistics the platform shares (views, likes, comments) for your own posts.</li>
        <li>
          WhatsApp customers you add yourself, with their consent record and, only if you note them, their group, birthday
          (day and month, no year) and the day they last came to your shop (only the date, nothing else about the visit).
          For farm shops, only if you note them: the crops a customer grows and the day each was sown or planted (no
          field, area, yield or money), and your own crop reminder lines.
        </li>
        <li>
          Customers who join a shop&apos;s list themselves from its &quot;join for offers&quot; QR: the mobile number they
          type, the name if they give one, and that they joined this way. They are added only to that shop&apos;s list,
          which only its owner sees. To stop too many requests, the number and the network address are counted only as
          keyed hashes, never stored as they are.
        </li>
        <li>Billing: your plan, payments and invoices (card and UPI details are handled by Razorpay, never stored by us).</li>
        <li>Reminder settings: whether you want reminder emails, and, if you turn on phone notifications, that phone&apos;s push address and keys (given by your browser), and which reminders were sent.</li>
        <li>Usage and security logs: what features were used, errors and sign-in events, to keep the service working and safe.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run the app for you: create content, make posters, reel previews and voiceovers, and publish or schedule posts only to the accounts you connect and only when you ask (or, with Premium Autopilot, after you approve each post).</li>
        <li>To show your plan, usage and analytics, and to process payments.</li>
        <li>
          To remind you, in the app, by email and (if you turn it on) by phone notification, before your website&apos;s paid
          year, your free Starter month or your free trial ends. By phone notification only: one a day about today&apos;s
          post if you pick a time, and every Monday morning one with last week&apos;s numbers of your own shop (website
          visitors, new posts, new customers). You can turn reminder emails off in Settings or with the link in every
          reminder email, and phone notifications (and the Monday summary) off in Settings.
        </li>
        <li>To protect the service (limits against abuse, security logs) and to fix problems.</li>
      </ul>
      <p>We do not sell your data, we do not use it for advertising, and we do not use your content to train AI models.</p>

      <h2>Service providers that process data for us</h2>
      <ul>
        <li>Supabase (database, sign-in, file storage, Mumbai region) and Vercel (app hosting, Mumbai region).</li>
        <li>Google Gemini (writing post text), OpenAI (AI-designed posters), Sarvam AI (voiceovers): they receive only the text needed for the request you made, with your business details for context.</li>
        <li>Pixabay (free stock photo search): receives the search words you type.</li>
        <li>Razorpay (payments).</li>
        <li>Resend (sending emails): receives your email address and the reminder text.</li>
        <li>
          Your browser&apos;s push service (for example Google for Chrome, Apple for Safari, Mozilla for Firefox), only if you
          turn on phone notifications: delivers the reminder to your phone; the reminder text is encrypted for your phone.
        </li>
        <li>Meta (Facebook, Instagram, WhatsApp) and Google (YouTube, Google Business Profile): receive the posts you publish to your own accounts.</li>
        <li>
          Synqora (the business study, only when you ask for it after the consent screen): receives only your shop&apos;s
          name, description, pincode, village, taluka and district, your products and services, who your customers are,
          how you sell and the study&apos;s language. Never your phone, email, WhatsApp number, UPI ID, customers or name.
          Synqora uses AI to write the study.
        </li>
      </ul>

      <h2>Google user data</h2>
      <p>
        When you connect YouTube or Google Business Profile, Dukaan Sathi uses the access you grant only to show your
        channel or business location in the app, to publish the posts you create to it, and to read the results of
        those posts. Dukaan Sathi&apos;s use and transfer of information received from Google APIs adheres to the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements. We do not use Google user data for advertising, do not sell it, do not
        let people read it except with your consent, for security or as required by law, and do not use it to train AI
        models.
      </p>

      <h2>Keeping your data safe</h2>
      <p>
        Every row of data is tied to its owner and protected by database access rules, files are private and shown only
        through short-lived links, platform tokens are encrypted, and keys stay on our servers. No system is perfectly
        secure, but we work to protect your information and fix problems quickly.
      </p>
      <p>
        On your own phone: words you are still writing in the Create box, your shop description and offer messages are
        kept in your phone&apos;s browser so that a dropped net or a reload does not lose them, together with which customers
        you have already sent an offer or wish to. A customer&apos;s review you are replying to is kept only until you close
        that tab. None of this reaches our servers until you tap to send it, and Log out removes it from the phone.
      </p>
      <p>
        People who open a shop&apos;s website: we count how many times the website was opened each day, as one number per
        shop per day, and show it only to that shop&apos;s owner. We do not keep anything about the visitor: no network
        address, phone, browser details or cookie. The visitor&apos;s own browser remembers only the date it was last
        counted, so one phone is counted once a day; that date never leaves the phone. Daily numbers are removed after
        about 13 months.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your data while your account exists. Content, pictures and voiceovers you delete are removed. When you
        disconnect a platform, its tokens are removed and scheduled posts to it are cancelled. Payment records are kept as
        long as the law requires.
      </p>

      <h2>Your choices and data deletion</h2>
      <ul>
        <li>See and change your business details, content and settings in the app at any time.</li>
        <li>Delete content, pictures and posters in the app; disconnect any platform from Connected accounts.</li>
        <li>Remove a business study from its page: it is removed in Dukaan Sathi and Synqora is asked to remove its copy.</li>
        <li>
          To delete your whole account and all its data, <ContactLine /> from the email address of your account. We delete
          it within 30 days and confirm by email. Facebook, Instagram, YouTube and Google permissions can also be removed
          from those platforms&apos; own settings.
        </li>
      </ul>

      <h2>Children</h2>
      <p>Dukaan Sathi is for business owners and is not meant for children under 18.</p>

      <h2>Changes</h2>
      <p>If we change this policy we update the date above and, for important changes, tell you in the app.</p>

      <h2>Contact</h2>
      <p>
        For any question about your data, <ContactLine />.
      </p>
    </LegalPage>
  )
}
