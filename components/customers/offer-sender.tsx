'use client'

import { Plus } from 'lucide-react'
import { useId, useState } from 'react'
import { CustomerSendList, type OfferCustomer } from '@/components/customers/send-list'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { OFFER_MESSAGE_MAX } from '@/lib/config/customers'
import type { GroupFilter } from '@/lib/customers/groups'
import { appendPiece, offerText } from '@/lib/customers/offer'
import { parseStored, useStored, writeStored } from '@/lib/drafts/store'
import { useI18n } from '@/lib/i18n/provider'

export type { OfferCustomer }

export interface OfferPiece {
  key: string
  label: string
  text: string
}

const DRAFT_KEY = 'ds-offer-draft'
const SENT_KEY = 'ds-offer-sent'

/**
 * "ग्राहकांना ऑफर पाठवा" (competitor features stage 3): the owner writes the offer (ready pieces from the shop's saved
 * prices and website can be added), sees exactly what customers get (the stop line is always added), then taps
 * "पाठवा" for one customer at a time: WhatsApp opens on the owner's phone with the message, and the owner presses
 * Send there. The app sends nothing itself.
 */
export function OfferSender({
  customers,
  pieces,
  optOutLine,
  initialFilter,
}: {
  customers: OfferCustomer[]
  pieces: OfferPiece[]
  optOutLine: string
  /** Competitor features stage 21: the group a "{group} गटाला ऑफर पाठवा" link opened. */
  initialFilter?: GroupFilter
}) {
  const { t } = useI18n()
  const id = useId()
  const draftRaw = useStored(DRAFT_KEY)
  // null until the owner types: the saved draft (if any) is shown until then.
  const [typed, setTyped] = useState<string | null>(null)
  const body = typed ?? parseStored<string>(draftRaw) ?? ''
  const setBody = (update: (current: string) => string) => {
    const next = update(body)
    setTyped(next)
    writeStored(DRAFT_KEY, next)
  }
  const text = offerText(body, optOutLine)

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby={`${id}-write`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id={`${id}-write`} className="font-display text-lg font-bold">
          {t('customers.send.step1')}
        </h2>
        {pieces.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">{t('customers.send.addHelp')}</p>
            <div className="flex flex-wrap gap-2">
              {pieces.map((piece) => (
                <Button key={piece.key} variant="secondary" size="sm" className="rounded-full" onClick={() => setBody((b) => appendPiece(b, piece.text))}>
                  <Plus aria-hidden className="size-4" />
                  {piece.label}
                </Button>
              ))}
            </div>
          </div>
        )}
        <label htmlFor={`${id}-body`} className="text-sm font-semibold">
          {t('customers.send.label')}
        </label>
        <Textarea
          id={`${id}-body`}
          value={body}
          onChange={(e) => setBody(() => e.target.value)}
          rows={6}
          maxLength={OFFER_MESSAGE_MAX}
          placeholder={t('customers.send.placeholder')}
        />
        {text && (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold">{t('customers.send.preview')}</p>
            <p className="rounded-2xl bg-[#e7fbe0] p-3 text-sm whitespace-pre-line text-[#17201c]">{text}</p>
          </div>
        )}
      </section>

      <section aria-labelledby={`${id}-send`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <CustomerSendList
          heading={
            <h2 id={`${id}-send`} className="font-display text-lg font-bold">
              {t('customers.send.step2')}
            </h2>
          }
          customers={customers}
          text={text}
          sentKey={SENT_KEY}
          emptyHint={t('customers.send.writeFirst')}
          initialFilter={initialFilter}
        />
      </section>
    </div>
  )
}
