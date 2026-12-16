'use client'

import { Check, Send } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { CUSTOMER_AWAY_DAYS } from '@/lib/config/customers'
import { SHOW_CUSTOMER_EXTRAS } from '@/lib/config/hidden'
import { ALL_GROUPS, cleanGroupName, groupCounts, type GroupFilter, inGroup, sameFilter, sameGroup } from '@/lib/customers/groups'
import { messageKey, whatsAppSendLink } from '@/lib/customers/offer'
import { parseStored, useStored, writeStored } from '@/lib/drafts/store'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

export interface OfferCustomer {
  id: string
  name: string
  phone: string
  /** Competitor features stage 21: the customer's group, to send to one group at a time. */
  group?: string | null
  /** Competitor features stage 28: not come for CUSTOMER_AWAY_DAYS days (worked out on the server). */
  away?: boolean
  /** Competitor features stage 30: this customer's own message (with their name), instead of the shared `text`. */
  message?: string
  /** Competitor features stage 30: a short note for the owner after the number (never sent). */
  note?: string
}

/*
 * Per-phone conveniences only (a draft, the "पाठवलं" ticks), kept in the browser (`lib/drafts/store.ts`): pages work the
 * same without them. Shared by "ग्राहकांना ऑफर पाठवा" (stage 3), "सणाची ऑफर" (stage 5) and "WhatsApp वस्तूंची यादी"
 * (stage 20); each passes its own keys. Stage 21: when customers have groups, chips show one group at a time; stage
 * 28 adds a chip for customers who have not come for a long time.
 */

type SentMark = { key: string; ids: string[] }

/**
 * One "पाठवा" button per customer: WhatsApp opens on the owner's phone with `text` for that customer, and the owner
 * presses Send there (the app sends nothing). Ticks belong to one message and start again when it changes. Without
 * a message (`text` empty) the buttons stay off and `emptyHint` says what to do first. `initialFilter` opens the list
 * on one group (from a "{group} गटाला ऑफर पाठवा" link); the owner can change it with the chips.
 */
export function CustomerSendList({
  heading,
  intro,
  customers,
  text,
  sentKey,
  emptyHint,
  initialFilter = ALL_GROUPS,
}: {
  /** The step's heading, shown beside the "2 of 5 sent" count. */
  heading: ReactNode
  /** Shown under the heading (e.g. the message preview). */
  intro?: ReactNode
  customers: OfferCustomer[]
  text: string
  sentKey: string
  emptyHint: string
  initialFilter?: GroupFilter
}) {
  const { t, locale } = useI18n()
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

  // Competitor features stage 21: chips for the groups of these customers; a chosen group that is not among them
  // (or "no group" when everyone has one) shows everyone.
  const [chosen, setChosen] = useState<GroupFilter>(initialFilter)
  const groups = useMemo(() => groupCounts(customers, locale), [customers, locale])
  const ungrouped = customers.filter((c) => !cleanGroupName(c.group)).length
  const away = customers.filter((c) => c.away).length
  const filter =
    (chosen.kind === 'group' && !groups.some((g) => sameGroup(g.name, chosen.name))) ||
    (chosen.kind === 'none' && (ungrouped === 0 || groups.length === 0)) ||
    (chosen.kind === 'away' && (away === 0 || away === customers.length))
      ? ALL_GROUPS
      : chosen
  const shown = customers.filter((c) => inGroup(c, filter))
  const done = shown.filter((c) => sent.includes(c.id)).length

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {heading}
        <p className="text-sm font-semibold" aria-live="polite">
          {t('customers.send.progress', { done, total: shown.length })}
        </p>
      </div>
      {intro}
      <p className="text-sm text-muted-foreground">{text ? t('customers.send.howTo') : emptyHint}</p>
      {/* Feature cleanup (owner's choice 2026-12-17): group and "away" chips are hidden with groups and last visit. */}
      {SHOW_CUSTOMER_EXTRAS && (groups.length > 0 || (away > 0 && away < customers.length)) && (
        <div role="group" aria-label={t('customers.group.sendFilter')} className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{t('customers.group.sendFilter')}</p>
          <div className="flex flex-wrap gap-2">
            <Chip selected={filter.kind === 'all'} onClick={() => setChosen(ALL_GROUPS)}>
              {t('customers.group.all', { n: customers.length })}
            </Chip>
            {groups.map((group) => {
              const option: GroupFilter = { kind: 'group', name: group.name }
              return (
                <Chip key={group.name} selected={sameFilter(filter, option)} onClick={() => setChosen(option)}>
                  {t('customers.group.count', { name: group.name, n: group.count })}
                </Chip>
              )
            })}
            {groups.length > 0 && ungrouped > 0 && (
              <Chip selected={filter.kind === 'none'} onClick={() => setChosen({ kind: 'none' })}>
                {t('customers.group.noneCount', { n: ungrouped })}
              </Chip>
            )}
            {away > 0 && away < customers.length && (
              <Chip selected={filter.kind === 'away'} onClick={() => setChosen({ kind: 'away' })}>
                {t('customers.away.chip', { days: CUSTOMER_AWAY_DAYS, n: away })}
              </Chip>
            )}
          </div>
        </div>
      )}
      {shown.length === 0 && <p className="text-sm text-muted-foreground">{t('customers.group.emptyFilter')}</p>}
      <ul data-testid="customer-send-list" className="flex flex-col divide-y divide-border">
        {shown.map((customer) => {
          const isSent = sent.includes(customer.id)
          return (
            <li key={customer.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{customer.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {customer.phone}
                  {customer.note ? ` · ${customer.note}` : ''}
                </span>
              </span>
              {text ? (
                <a
                  href={whatsAppSendLink(customer.phone, customer.message || text)}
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
