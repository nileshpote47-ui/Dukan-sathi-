'use client'

import { useId, useState } from 'react'
import { CustomerSendList, type OfferCustomer } from '@/components/customers/send-list'
import { Input } from '@/components/ui/input'
import { COMEBACK_LINE_MAX } from '@/lib/config/customers'
import { comebackMessage } from '@/lib/customers/comeback'
import type { GroupFilter } from '@/lib/customers/groups'
import { offerText } from '@/lib/customers/offer'
import { parseStored, useStored, writeStored } from '@/lib/drafts/store'
import { useI18n } from '@/lib/i18n/provider'

export interface ComebackItem extends OfferCustomer {
  /** The approved greeting for this customer, in the shop's post language (with their name when one is saved). */
  greeting: string
}

/** Removed on Log out (`LOG_OUT_PREFIXES`: 'ds-comeback-'). */
const LINE_KEY = 'ds-comeback-line'
const SENT_KEY = 'ds-comeback-sent'

/**
 * "परत या" message (competitor features stage 30): the ready greeting for each customer who has not come for a long
 * time, the owner's own optional line word for word and the shop's name, with the stop line always added. One
 * "पाठवा" per customer opens WhatsApp on the owner's phone with that customer's message; the owner presses Send there.
 * The app sends nothing itself and stores nothing on the server (the line and the ticks stay on this phone).
 */
export function ComebackSender({
  customers,
  plainGreeting,
  shopName,
  optOutLine,
  initialFilter,
}: {
  customers: ComebackItem[]
  /** The greeting without a name, for the preview. */
  plainGreeting: string
  shopName: string
  optOutLine: string
  initialFilter?: GroupFilter
}) {
  const { t } = useI18n()
  const id = useId()
  const lineRaw = useStored(LINE_KEY)
  // null until the owner types: the saved line (if any) is shown until then.
  const [typed, setTyped] = useState<string | null>(null)
  const line = typed ?? parseStored<string>(lineRaw) ?? ''
  const setLine = (value: string) => {
    setTyped(value)
    writeStored(LINE_KEY, value)
  }
  const messageFor = (greeting: string) => offerText(comebackMessage({ greeting, line, shop: shopName }), optOutLine)
  const preview = messageFor(customers.find((c) => c.greeting !== plainGreeting)?.greeting ?? plainGreeting)
  const items = customers.map(({ greeting, ...customer }) => ({ ...customer, message: messageFor(greeting) }))

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby={`${id}-write`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id={`${id}-write`} className="font-display text-lg font-bold">
          {t('comeback.step1')}
        </h2>
        <label htmlFor={`${id}-line`} className="text-sm font-semibold">
          {t('comeback.lineLabel')}
        </label>
        <Input
          id={`${id}-line`}
          value={line}
          onChange={(e) => setLine(e.target.value)}
          maxLength={COMEBACK_LINE_MAX}
          placeholder={t('comeback.linePlaceholder')}
        />
        <p className="text-sm text-muted-foreground">{t('comeback.lineHelp')}</p>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold">{t('customers.send.preview')}</p>
          <p data-testid="comeback-preview" className="rounded-2xl bg-[#e7fbe0] p-3 text-sm whitespace-pre-line text-[#17201c]">
            {preview}
          </p>
          <p className="text-xs text-muted-foreground">{t('comeback.previewHelp')}</p>
        </div>
      </section>

      <section aria-labelledby={`${id}-send`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <CustomerSendList
          heading={
            <h2 id={`${id}-send`} className="font-display text-lg font-bold">
              {t('comeback.step2')}
            </h2>
          }
          customers={items}
          text={messageFor(plainGreeting)}
          sentKey={SENT_KEY}
          emptyHint=""
          initialFilter={initialFilter}
        />
      </section>
    </div>
  )
}
