'use client'

import { Check, Send } from 'lucide-react'
import { useCallback, useState, useSyncExternalStore } from 'react'
import { ReadyCanvas } from '@/components/ready/ready-canvas'
import { ShareImageActions, SizeChips } from '@/components/ready/share-image-actions'
import { buttonVariants } from '@/components/ui/button'
import { READY_PICTURE_SIZES, type ReadyPictureSize } from '@/lib/config/ready'
import { whatsAppSendLink } from '@/lib/customers/offer'
import type { ReadyBrand } from '@/lib/data/ready'
import { useI18n } from '@/lib/i18n/provider'
import type { MeasureText } from '@/lib/media/poster-layout'
import { readyFileName } from '@/lib/ready/facts'
import { layoutGreeting } from '@/lib/ready/layouts'
import { cn } from '@/lib/utils/cn'

export interface WishCustomer {
  id: string
  name: string
  phone: string
  /** The ready wish for this customer, in the shop's post language (owner-approved line). */
  message: string
}

const SENT_KEY = 'ds-bday-sent'
const STORE_EVENT = 'ds-bday-store'

type SentMark = { day: string; ids: string[] }

// The "झालं" ticks are a per-phone convenience only; the page works the same without them.
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(STORE_EVENT, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(STORE_EVENT, callback)
  }
}
function readRaw(): string | null {
  try {
    return window.localStorage.getItem(SENT_KEY)
  } catch {
    return null
  }
}
function parseMark(raw: string | null): SentMark | null {
  try {
    const value = raw ? (JSON.parse(raw) as SentMark) : null
    return value && typeof value.day === 'string' && Array.isArray(value.ids) ? value : null
  } catch {
    return null
  }
}

/**
 * Today's birthdays (competitor features stage 4): one "शुभेच्छा पाठवा" per customer opens WhatsApp on the owner's
 * phone with the ready wish (a wish only: no offer and no stop line, owner's decision 2026-12-12); the owner presses
 * send there. The app sends nothing itself. Ticks are kept on this phone for today only.
 */
export function BirthdayWishes({ customers, today }: { customers: WishCustomer[]; today: string }) {
  const { t } = useI18n()
  const raw = useSyncExternalStore(subscribe, readRaw, () => null)
  const [marked, setMarked] = useState<SentMark | null>(null)
  const stored = parseMark(raw)
  const sent = [marked, stored].find((mark) => mark?.day === today)?.ids ?? []

  function markSent(id: string) {
    const next = { day: today, ids: sent.includes(id) ? sent : [...sent, id] }
    setMarked(next)
    try {
      window.localStorage.setItem(SENT_KEY, JSON.stringify(next))
      window.dispatchEvent(new Event(STORE_EVENT))
    } catch {
      // Private window or storage blocked: the ticks are just not remembered.
    }
  }

  return (
    <ul className="flex flex-col divide-y divide-border">
      {customers.map((customer) => {
        const isSent = sent.includes(customer.id)
        return (
          <li key={customer.id} className="flex flex-col gap-2 py-3">
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{customer.name}</span>
                <span className="block text-sm text-muted-foreground">{customer.phone}</span>
              </span>
              <a
                href={whatsAppSendLink(customer.phone, customer.message)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => markSent(customer.id)}
                aria-label={t(isSent ? 'customers.bday.againTo' : 'customers.bday.sendTo', { name: customer.name })}
                className={cn(buttonVariants({ variant: isSent ? 'secondary' : 'primary', size: 'md' }), 'shrink-0 rounded-full')}
              >
                {isSent ? <Check aria-hidden className="size-4" /> : <Send aria-hidden className="size-4" />}
                {isSent ? t('customers.bday.sent') : t('customers.bday.send')}
              </a>
            </div>
            <p className="rounded-2xl bg-[#e7fbe0] p-3 text-sm whitespace-pre-line text-[#17201c]">{customer.message}</p>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * One birthday wish picture for everyone (no customer name on it, owner's decision 2026-12-12), drawn on this phone
 * from owner-approved words and the shop's name; shared through the phone's share menu or downloaded.
 */
export function BirthdayPicture({ title, line, shopName, footerLine, brand }: { title: string; line: string; shopName: string; footerLine: string; brand: ReadyBrand }) {
  const { t } = useI18n()
  const [size, setSize] = useState<ReadyPictureSize>('post')
  const [file, setFile] = useState<File | null>(null)
  const { width, height } = READY_PICTURE_SIZES[size]
  const build = useCallback(
    (measure: MeasureText, hasLogo: boolean) => layoutGreeting({ width, height, title, line, morning: false, shopName, footerLine, colors: brand.colors, hasLogo, measure }),
    [width, height, title, line, shopName, footerLine, brand.colors],
  )
  return (
    <div className="flex flex-col gap-4">
      <ReadyCanvas
        width={width}
        height={height}
        build={build}
        logoUrl={brand.logoUrl}
        fileName={readyFileName(shopName, 'birthday', 'jpg')}
        type="image/jpeg"
        label={t('customers.bday.pictureAlt', { shop: shopName })}
        onFile={setFile}
        className="mx-auto max-w-sm"
      />
      <SizeChips value={size} onChange={setSize} />
      <ShareImageActions file={file} />
    </div>
  )
}
