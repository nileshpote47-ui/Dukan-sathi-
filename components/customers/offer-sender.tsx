'use client'

import { Check, Plus, Send } from 'lucide-react'
import { useId, useMemo, useState, useSyncExternalStore } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { OFFER_MESSAGE_MAX } from '@/lib/config/customers'
import { appendPiece, messageKey, offerText, whatsAppSendLink } from '@/lib/customers/offer'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

export interface OfferCustomer {
  id: string
  name: string
  phone: string
}

export interface OfferPiece {
  key: string
  label: string
  text: string
}

const DRAFT_KEY = 'ds-offer-draft'
const SENT_KEY = 'ds-offer-sent'
const STORE_EVENT = 'ds-offer-store'

type SentMark = { key: string; ids: string[] }

// Per-phone conveniences only (the draft and the "झालं" ticks); the page works the same without them.
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(STORE_EVENT, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(STORE_EVENT, callback)
  }
}
function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}
function parse<T>(raw: string | null): T | null {
  try {
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
function writeStore(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new Event(STORE_EVENT))
  } catch {
    // Private window or storage blocked: the ticks are just not remembered.
  }
}
const useStored = (key: string) =>
  useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  )

/**
 * "ग्राहकांना ऑफर पाठवा" (competitor features stage 3): the owner writes the offer (ready pieces from the shop's saved
 * prices and website can be added), sees exactly what customers get (the stop line is always added), then taps
 * "पाठवा" for one customer at a time: WhatsApp opens on the owner's phone with the message, and the owner presses
 * Send there. The app sends nothing itself.
 */
export function OfferSender({ customers, pieces, optOutLine }: { customers: OfferCustomer[]; pieces: OfferPiece[]; optOutLine: string }) {
  const { t } = useI18n()
  const id = useId()
  const draftRaw = useStored(DRAFT_KEY)
  const sentRaw = useStored(SENT_KEY)
  // null until the owner types: the saved draft (if any) is shown until then.
  const [typed, setTyped] = useState<string | null>(null)
  // Ticks of this visit, kept even when the phone does not let the page store them.
  const [marked, setMarked] = useState<SentMark | null>(null)
  const body = typed ?? parse<string>(draftRaw) ?? ''
  const setBody = (update: (current: string) => string) => {
    const next = update(body)
    setTyped(next)
    writeStore(DRAFT_KEY, next)
  }
  const text = offerText(body, optOutLine)
  const key = useMemo(() => messageKey(text), [text])
  const storedSent = useMemo(() => parse<SentMark>(sentRaw), [sentRaw])
  const current = [marked, storedSent].find((mark) => mark?.key === key)
  const sent = current?.ids ?? []

  function markSent(customerId: string) {
    const next = { key, ids: sent.includes(customerId) ? sent : [...sent, customerId] }
    setMarked(next)
    writeStore(SENT_KEY, next)
  }

  function startAgain() {
    const next = { key, ids: [] }
    setMarked(next)
    writeStore(SENT_KEY, next)
  }

  const done = customers.filter((c) => sent.includes(c.id)).length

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
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id={`${id}-send`} className="font-display text-lg font-bold">
            {t('customers.send.step2')}
          </h2>
          <p className="text-sm font-semibold" aria-live="polite">
            {t('customers.send.progress', { done, total: customers.length })}
          </p>
        </div>
        <p className="text-sm text-muted-foreground">{text ? t('customers.send.howTo') : t('customers.send.writeFirst')}</p>
        <ul className="flex flex-col divide-y divide-border">
          {customers.map((customer) => {
            const isSent = sent.includes(customer.id)
            return (
              <li key={customer.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{customer.name}</span>
                  <span className="block text-sm text-muted-foreground">{customer.phone}</span>
                </span>
                {text ? (
                  <a
                    href={whatsAppSendLink(customer.phone, text)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => markSent(customer.id)}
                    aria-label={t(isSent ? 'customers.send.againTo' : 'customers.send.to', { name: customer.name })}
                    className={cn(buttonVariants({ variant: isSent ? 'secondary' : 'primary', size: 'md' }), 'shrink-0 rounded-full')}
                  >
                    {isSent ? <Check aria-hidden className="size-4" /> : <Send aria-hidden className="size-4" />}
                    {isSent ? t('customers.send.sent') : t('customers.send.send')}
                  </a>
                ) : (
                  <Button size="md" className="shrink-0 rounded-full" disabled>
                    <Send aria-hidden className="size-4" />
                    {t('customers.send.send')}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
        {done > 0 && (
          <Button variant="ghost" size="sm" className="self-start" onClick={startAgain}>
            {t('customers.send.startAgain')}
          </Button>
        )}
        <p className="text-xs text-muted-foreground">{t('customers.send.caution')}</p>
      </section>
    </div>
  )
}
