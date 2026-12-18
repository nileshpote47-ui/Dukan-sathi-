'use client'

import { Send, UserPlus } from 'lucide-react'
import Link from 'next/link'
import { useId, useState } from 'react'
import { CustomerSendList, type OfferCustomer } from '@/components/customers/send-list'
import { SharePostActions } from '@/components/publishing/share-post-actions'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { useI18n } from '@/lib/i18n/provider'
import { REVIEW_SENT_KEY, reviewSendLink } from '@/lib/ready/review-ask'
import { cn } from '@/lib/utils/cn'

/**
 * "ग्राहकांना review मागा" (competitor features stage 2): a ready WhatsApp message with the owner's saved Google review
 * link. The owner can change the words before sending (nothing is saved); WhatsApp opens on their own phone and the
 * app sends nothing itself.
 *
 * Stage 23 (owner's report, features 12 and 38): with `customers` (the review page, not the setup step) the same
 * message also goes one tap at a time from the owner's own WhatsApp: to the customer at the counter by their typed
 * number (never stored), and to the customers in "माझे ग्राहक" who still want messages. Every customer gets the same
 * words (Google's rule: never only happy customers, never anything in return).
 */
export function ReviewMessage({
  initial,
  customers,
  customersHref,
}: {
  initial: string
  customers?: OfferCustomer[]
  customersHref?: string
}) {
  const { t } = useI18n()
  const [text, setText] = useState(initial)
  const [number, setNumber] = useState('')
  const [tried, setTried] = useState(false)
  const id = useId()
  const nowLink = reviewSendLink(number, text)
  const showInvalid = tried && number.trim() !== '' && !nowLink

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {t('ready.review.label')}
        </label>
        <Textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={7} maxLength={1000} />
        <SharePostActions text={text} />
        <p className="text-xs text-muted-foreground">{t('ready.review.hint')}</p>
      </div>

      {customers && (
        <>
          <p data-testid="review-rule" className="rounded-xl bg-primary-soft p-3 text-sm">
            {t('ready.review.rule')}
          </p>

          <section aria-labelledby={`${id}-now`} data-testid="review-now" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
            <h2 id={`${id}-now`} className="font-display text-lg font-bold">
              {t('ready.review.now.title')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('ready.review.now.help')}</p>
            <label htmlFor={`${id}-number`} className="text-sm font-semibold">
              {t('ready.review.now.label')}
            </label>
            <Input
              id={`${id}-number`}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="98765 43210"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              onBlur={() => setTried(true)}
              aria-invalid={showInvalid}
              aria-describedby={showInvalid ? `${id}-number-error` : undefined}
              maxLength={20}
            />
            {showInvalid && (
              <p id={`${id}-number-error`} role="alert" className="text-sm font-medium text-destructive">
                {t('ready.review.now.invalid')}
              </p>
            )}
            {nowLink ? (
              <a
                href={nowLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setNumber('')}
                className={cn(buttonVariants({ size: 'lg' }), 'w-full rounded-2xl')}
              >
                <Send aria-hidden className="size-5" />
                {t('ready.review.now.send')}
              </a>
            ) : (
              <Button size="lg" className="w-full rounded-2xl opacity-60" onClick={() => setTried(true)} aria-disabled="true">
                <Send aria-hidden className="size-5" />
                {t('ready.review.now.send')}
              </Button>
            )}
          </section>

          <section aria-labelledby={`${id}-list`} data-testid="review-list" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
            {customers.length > 0 ? (
              <CustomerSendList
                heading={
                  <h2 id={`${id}-list`} className="font-display text-lg font-bold">
                    {t('ready.review.list.title')}
                  </h2>
                }
                customers={customers}
                text={text.trim()}
                sentKey={REVIEW_SENT_KEY}
                emptyHint={t('customers.send.writeFirst')}
              />
            ) : (
              <>
                <h2 id={`${id}-list`} className="font-display text-lg font-bold">
                  {t('ready.review.list.title')}
                </h2>
                <p className="text-sm text-muted-foreground">{t('ready.review.list.empty')}</p>
                {customersHref && (
                  <Link href={customersHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
                    <UserPlus aria-hidden className="size-5" />
                    {t('ready.review.list.add')}
                  </Link>
                )}
              </>
            )}
          </section>
        </>
      )}
    </div>
  )
}
