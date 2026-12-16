'use client'

import { Check, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { whatsAppSendLink } from '@/lib/customers/offer'
import { parseStored, useStored, writeStored } from '@/lib/drafts/store'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

export interface CropReminderItem {
  /** One crop of one customer, one step of the plan, its day (`reminderKey()`). */
  key: string
  name: string
  phone: string
  /** "कापूस · 45 व्या दिवसाचा reminder" */
  title: string
  /** "2 दिवस उशीर", or null on the day itself. */
  late: string | null
  /** The ready message with the stop line, built on the server from approved words and the owner's own line. */
  message: string
}

/** Removed on Log out (`LOG_OUT_PREFIXES`). */
const SENT_KEY = 'ds-crop-sent'
/** Older ticks are dropped: a reminder stays on the list for a few days only. */
const SENT_KEEP = 300

type SentMark = { keys: string[] }

/**
 * Today's crop reminders (competitor features stage 29): one "पाठवा" per reminder opens WhatsApp on the owner's phone
 * with the ready message for that farmer; the owner presses send there. The app sends nothing itself. The "पाठवलं"
 * ticks are kept on this phone only (a convenience: the page works the same without them).
 */
export function CropReminderList({ items }: { items: CropReminderItem[] }) {
  const { t } = useI18n()
  const raw = useStored(SENT_KEY)
  const [marked, setMarked] = useState<string[]>([])
  const stored = useMemo(() => parseStored<SentMark>(raw)?.keys ?? [], [raw])
  const sent = new Set([...stored, ...marked])

  function markSent(key: string) {
    if (sent.has(key)) return
    setMarked((keys) => [...keys, key])
    writeStored(SENT_KEY, { keys: [...stored.filter((k) => k !== key), key].slice(-SENT_KEEP) })
  }

  return (
    <ul className="flex flex-col divide-y divide-border" data-testid="crop-reminders">
      {items.map((item) => {
        const isSent = sent.has(item.key)
        return (
          <li key={item.key} className="flex flex-col gap-2 py-3">
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{item.name}</span>
                <span className="block text-sm text-muted-foreground">{item.title}</span>
                {item.late && <span className="mt-0.5 inline-block rounded-full border border-accent/50 bg-accent-soft px-2 py-0.5 text-xs font-semibold text-foreground">{item.late}</span>}
              </span>
              <a
                href={whatsAppSendLink(item.phone, item.message)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => markSent(item.key)}
                aria-label={t(isSent ? 'crops.againTo' : 'crops.sendTo', { name: item.name })}
                className={cn(buttonVariants({ variant: isSent ? 'secondary' : 'primary', size: 'md' }), 'shrink-0 rounded-full')}
              >
                {isSent ? <Check aria-hidden className="size-4" /> : <Send aria-hidden className="size-4" />}
                {isSent ? t('crops.sent') : t('crops.send')}
              </a>
            </div>
            <p className="rounded-2xl bg-[#e7fbe0] p-3 text-sm whitespace-pre-line text-[#17201c]">{item.message}</p>
          </li>
        )
      })}
    </ul>
  )
}
