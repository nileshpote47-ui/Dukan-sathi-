'use client'

import { Check, Send } from 'lucide-react'
import { type ReactNode, useMemo, useState, useSyncExternalStore } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { messageKey, whatsAppSendLink } from '@/lib/customers/offer'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

export interface OfferCustomer {
  id: string
  name: string
  phone: string
}

/*
 * Per-phone conveniences only (a draft, the "पाठवलं" ticks), kept in the browser: pages work the same without them.
 * Shared by "ग्राहकांना ऑफर पाठवा" (stage 3) and "सणाची ऑफर" (stage 5); each passes its own keys.
 */
const STORE_EVENT = 'ds-offer-store'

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
export function parseStored<T>(raw: string | null): T | null {
  try {
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
export function writeStored(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new Event(STORE_EVENT))
  } catch {
    // Private window or storage blocked: it is just not remembered.
  }
}
export const useStored = (key: string) =>
  useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  )

type SentMark = { key: string; ids: string[] }

/**
 * One "पाठवा" button per customer: WhatsApp opens on the owner's phone with `text` for that customer, and the owner
 * presses Send there (the app sends nothing). Ticks belong to one message and start again when it changes. Without
 * a message (`text` empty) the buttons stay off and `emptyHint` says what to do first.
 */
export function CustomerSendList({
  heading,
  intro,
  customers,
  text,
  sentKey,
  emptyHint,
}: {
  /** The step's heading, shown beside the "2 of 5 sent" count. */
  heading: ReactNode
  /** Shown under the heading (e.g. the message preview). */
  intro?: ReactNode
  customers: OfferCustomer[]
  text: string
  sentKey: string
  emptyHint: string
}) {
  const { t } = useI18n()
  const sentRaw = useStored(sentKey)
  // Ticks of this visit, kept even when the phone does not let the page store them.
  const [marked, setMarked] = useState<SentMark | null>(null)
  const key = useMemo(() => messageKey(text), [text])
  const storedSent = useMemo(() => parseStored<SentMark>(sentRaw), [sentRaw])
  const current = [marked, storedSent].find((mark) => mark?.key === key)
  const sent = current?.ids ?? []

  function markSent(customerId: string) {
    const next = { key, ids: sent.includes(customerId) ? sent : [...sent, customerId] }
    setMarked(next)
    writeStored(sentKey, next)
  }

  function startAgain() {
    const next = { key, ids: [] }
    setMarked(next)
    writeStored(sentKey, next)
  }

  const done = customers.filter((c) => sent.includes(c.id)).length

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {heading}
        <p className="text-sm font-semibold" aria-live="polite">
          {t('customers.send.progress', { done, total: customers.length })}
        </p>
      </div>
      {intro}
      <p className="text-sm text-muted-foreground">{text ? t('customers.send.howTo') : emptyHint}</p>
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
    </>
  )
}
