'use client'

import { Pencil, Tags, Users } from 'lucide-react'
import Link from 'next/link'
import { useId, useMemo, useState } from 'react'
import { CustomerSendList, type OfferCustomer } from '@/components/customers/send-list'
import { SharePostActions } from '@/components/publishing/share-post-actions'
import { Button, buttonVariants } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Checkbox } from '@/components/ui/input'
import { RATE_CARD_TITLES, readyToolPath, type RateCardTitle } from '@/lib/config/ready'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { defaultRateTitle } from '@/lib/ready/facts'
import { buildItemList, customerListText, defaultListSelection, type ItemListWords, type ListItem } from '@/lib/ready/item-list'
import { cn } from '@/lib/utils/cn'

const SENT_KEY = 'ds-list-sent'

/**
 * "WhatsApp वस्तूंची यादी" (competitor features stage 20): the owner ticks what is for sale, picks the heading, sees
 * exactly what customers get, then shares or copies it (any chat, group or status), or sends it to customers who
 * agreed, one at a time from their own WhatsApp (the stop line is always added there). Prices are the owner's own
 * words, changed on the rate card; nothing here is stored, written by AI or sent by the app.
 */
export function ItemListMaker({
  items,
  headings,
  words,
  optOutLine,
  customers,
  offeringsHref,
  customersHref,
}: {
  items: ListItem[]
  /** The message heading for each choice, in the shop's post language ("today" carries today's date). */
  headings: Record<RateCardTitle, string>
  words: Omit<ItemListWords, 'heading'>
  optOutLine: string
  customers: OfferCustomer[]
  offeringsHref: string
  customersHref: string
}) {
  const { t } = useI18n()
  const id = useId()
  const [title, setTitle] = useState<RateCardTitle>(() => defaultRateTitle(items))
  const [selected, setSelected] = useState<string[]>(() => defaultListSelection(items))
  const [withOrderLine, setWithOrderLine] = useState(true)

  const list = useMemo(
    () => buildItemList(items, selected, { ...words, heading: headings[title], orderLine: withOrderLine ? words.orderLine : '' }),
    [items, selected, words, headings, title, withOrderLine],
  )
  const allTicked = selected.length === items.length
  const toggle = (itemId: string) => setSelected((all) => (all.includes(itemId) ? all.filter((x) => x !== itemId) : [...all, itemId]))
  const noPrices = items.every((i) => !i.price.trim())

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby={`${id}-message`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id={`${id}-message`} className="font-display text-lg font-bold">
          {t('ready.list.messageTitle')}
        </h2>
        <div role="group" aria-label={t('ready.rate.titleLabel')} className="flex flex-wrap gap-2">
          {RATE_CARD_TITLES.map((key) => (
            <Chip key={key} selected={title === key} onClick={() => setTitle(key)}>
              {t(`ready.rate.heading.${key}` as MessageKey)}
            </Chip>
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
          <Checkbox checked={withOrderLine} onChange={() => setWithOrderLine((on) => !on)} />
          {t('ready.list.withOrderLine')}
        </label>
        {list.text ? (
          <p data-testid="item-list-preview" className="rounded-2xl bg-[#e7fbe0] p-3 text-sm whitespace-pre-line text-[#17201c]">
            {list.text}
          </p>
        ) : (
          <p className="rounded-2xl border border-accent/40 bg-accent-soft p-3 text-sm font-medium">{t('ready.list.pickOne')}</p>
        )}
        {list.left > 0 && list.shown > 0 && (
          <p role="status" className="rounded-2xl border border-accent/40 bg-accent-soft p-3 text-sm font-medium text-accent-ink">
            {t('ready.list.tooLong', { n: list.left })}
          </p>
        )}
        {list.text && <SharePostActions text={list.text} />}
        <p className="text-xs text-muted-foreground">{t('ready.list.shareHint')}</p>
      </section>

      <section aria-labelledby={`${id}-items`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id={`${id}-items`} className="font-display text-lg font-bold">
            {t('ready.rate.itemsTitle')}
          </h2>
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {t('ready.list.count', { n: list.shown })}
          </span>
        </div>
        {noPrices && <p className="text-sm text-muted-foreground">{t('ready.list.noPrices')}</p>}
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setSelected(allTicked ? [] : defaultListSelection(items))}>
          {t(allTicked ? 'ready.list.untickAll' : 'ready.list.tickAll')}
        </Button>
        <ul className="flex flex-col divide-y divide-border">
          {items.map((item) => (
            <li key={item.id}>
              <label className="flex min-h-11 items-center gap-3 py-2">
                <Checkbox checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />
                <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                <span className={cn('max-w-[45%] shrink-0 truncate text-sm', item.price.trim() ? 'text-foreground' : 'text-muted-foreground')}>
                  {item.price.trim() || t('ready.list.noPrice')}
                </span>
              </label>
            </li>
          ))}
        </ul>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href={readyToolPath('rate-card')} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
            <Tags aria-hidden className="size-5" />
            {t('ready.list.editPrices')}
          </Link>
          <Link href={offeringsHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
            <Pencil aria-hidden className="size-5" />
            {t('ready.rate.editList')}
          </Link>
        </div>
      </section>

      <section aria-labelledby={`${id}-send`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        {customers.length > 0 ? (
          <CustomerSendList
            heading={
              <h2 id={`${id}-send`} className="font-display text-lg font-bold">
                {t('ready.list.toCustomers')}
              </h2>
            }
            customers={customers}
            text={customerListText(list.text, optOutLine)}
            sentKey={SENT_KEY}
            emptyHint={t('ready.list.pickOne')}
          />
        ) : (
          <>
            <h2 id={`${id}-send`} className="font-display text-lg font-bold">
              {t('ready.list.toCustomers')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('ready.list.noCustomers')}</p>
            <Link href={customersHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
              <Users aria-hidden className="size-5" />
              {t('ready.join.toCustomers')}
            </Link>
          </>
        )}
      </section>
    </div>
  )
}
