import { MessageSquareHeart, MessageSquareReply } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { ReviewMessage } from '@/components/ready/review-message'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMERS_PATH } from '@/lib/config/customers'
import { REVIEW_REPLY_PATH } from '@/lib/config/review-reply'
import { GOOGLE_REVIEW_LINK_HOSTS, setupStepPath } from '@/lib/config/setup'
import { isAway } from '@/lib/customers/visits'
import { pictureLanguage } from '@/lib/data/ready'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getSetupState } from '@/lib/data/setup'
import { getTranslator } from '@/lib/i18n'
import { reviewMessage } from '@/lib/ready/facts'
import { cn } from '@/lib/utils/cn'
import { istDateKey } from '@/lib/utils/datetime'
import { googleLink } from '@/lib/validation/setup'

export const metadata: Metadata = { title: 'Ask for reviews' }

/**
 * "ग्राहकांना review मागा" (competitor features stage 2): a ready WhatsApp message with the owner's saved Google
 * review link. Without a saved link it points to the Review QR step, where the link is saved.
 *
 * Stage 23 (owner's report, features 12 and 38): the same message one tap at a time from the owner's own WhatsApp, to
 * the customer at the counter (typed number, never stored) and to the customers in "माझे ग्राहक" who still want
 * messages. Nothing is stored or sent by the app; no credit is used.
 */
export default async function ReviewMessagePage() {
  const [{ business, profile }, state, contacts] = await Promise.all([requireOnboardedBusiness(), getSetupState(), listWhatsAppContacts()])
  const t = getTranslator(profile?.preferred_language)
  const link = state?.setup?.google_review_url ? googleLink(state.setup.google_review_url, GOOGLE_REVIEW_LINK_HOSTS) : null
  // Competitor features stage 28: customers who have not come for a long time get their own chip.
  const todayKey = istDateKey(new Date())
  const customers = contacts
    .filter((c) => !c.opted_out_at)
    .map((c) => ({ id: c.id, name: c.name?.trim() || c.phone_e164, phone: c.phone_e164, group: c.customer_group, away: isAway(c.last_visit_on, todayKey) }))

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.review.title')} help={t('ready.review.help')} tool="review" />
      {link ? (
        <ReviewMessage
          initial={reviewMessage(getTranslator(pictureLanguage(business, profile)), business.business_name, link)}
          customers={customers}
          customersHref={CUSTOMERS_PATH}
        />
      ) : (
        <EmptyState
          icon={MessageSquareHeart}
          title={t('ready.review.emptyTitle')}
          body={t('ready.review.emptyHelp')}
          action={
            <Link href={setupStepPath('REVIEW_QR')} className={cn(buttonVariants({ size: 'lg' }), 'rounded-2xl')}>
              {t('ready.review.addLink')}
            </Link>
          }
        />
      )}
      <Link
        href={REVIEW_REPLY_PATH}
        data-testid="review-reply-link"
        className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'min-h-12 justify-start gap-3 rounded-2xl')}
      >
        <MessageSquareReply className="size-5 shrink-0" aria-hidden />
        {t('reviewReply.fromAsk')}
      </Link>
    </div>
  )
}
