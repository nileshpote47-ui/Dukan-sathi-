'use client'

import { Loader2, Pencil, Save } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useMemo, useState, useTransition } from 'react'
import { saveRatePricesAction } from '@/app/dashboard/ready/actions'
import { ReadyCanvas } from '@/components/ready/ready-canvas'
import { ShareImageActions, SizeChips } from '@/components/ready/share-image-actions'
import { Button, buttonVariants } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Checkbox, Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { OFFERING_PRICE_MAX } from '@/lib/config/offerings'
import { RATE_CARD_MAX_ITEMS, RATE_CARD_TITLES, READY_PICTURE_SIZES, type RateCardTitle, type ReadyPictureSize } from '@/lib/config/ready'
import type { ReadyBrand } from '@/lib/data/ready'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { defaultRateSelection, defaultRateTitle, rateRows, readyFileName, type RateItem } from '@/lib/ready/facts'
import { layoutRateCard } from '@/lib/ready/layouts'
import type { MeasureText } from '@/lib/media/poster-layout'
import { cn } from '@/lib/utils/cn'

/**
 * "दरपत्रक / आजचे भाव" (competitor features stage 2): the owner ticks products and services, can change a price
 * right here (saved to the shop's own list with "किमती जतन करा", owner's decision 2026-12-12), and shares the picture.
 * Prices are always the owner's own words; nothing is written by AI and nothing is stored as a picture.
 */
export function RateCardMaker({
  items,
  titles,
  dateText,
  shopName,
  footerLine,
  brand,
  offeringsHref,
}: {
  items: RateItem[]
  /** The picture's heading for each choice, in the shop's post language. */
  titles: Record<RateCardTitle, string>
  dateText: string
  shopName: string
  footerLine: string
  brand: ReadyBrand
  offeringsHref: string
}) {
  const { t } = useI18n()
  const toast = useToast()
  const [title, setTitle] = useState<RateCardTitle>(() => defaultRateTitle(items))
  const [size, setSize] = useState<ReadyPictureSize>('post')
  const [selected, setSelected] = useState<string[]>(() => defaultRateSelection(items))
  const [saved, setSaved] = useState<Record<string, string>>(() => Object.fromEntries(items.map((i) => [i.id, i.price])))
  const [prices, setPrices] = useState<Record<string, string>>(saved)
  const [file, setFile] = useState<File | null>(null)
  const [saving, startSaving] = useTransition()

  const current = useMemo(() => items.map((i) => ({ ...i, price: prices[i.id] ?? '' })), [items, prices])
  const rows = useMemo(() => rateRows(current, selected), [current, selected])
  const changed = items.filter((i) => (prices[i.id] ?? '').trim() !== (saved[i.id] ?? '').trim())
  const { width, height } = READY_PICTURE_SIZES[size]

  const build = useCallback(
    (measure: MeasureText, hasLogo: boolean) =>
      layoutRateCard({
        width,
        height,
        title: titles[title],
        dateText: title === 'today' ? dateText : null,
        rows,
        shopName,
        footerLine,
        colors: brand.colors,
        hasLogo,
        measure,
      }),
    [width, height, titles, title, dateText, rows, shopName, footerLine, brand.colors],
  )

  const toggle = (id: string) => setSelected((all) => (all.includes(id) ? all.filter((x) => x !== id) : all.length >= RATE_CARD_MAX_ITEMS ? all : [...all, id]))

  const setPrice = (id: string, value: string) => {
    setPrices((all) => ({ ...all, [id]: value }))
    // A new price ticks the item (while there is room); an emptied price unticks it.
    setSelected((all) => (!value.trim() ? all.filter((x) => x !== id) : all.includes(id) || all.length >= RATE_CARD_MAX_ITEMS ? all : [...all, id]))
  }

  const save = () =>
    startSaving(async () => {
      const result = await saveRatePricesAction(changed.map((i) => ({ id: i.id, price_text: prices[i.id] ?? '' })))
      if (result.ok) {
        setSaved((all) => ({ ...all, ...Object.fromEntries(changed.map((i) => [i.id, prices[i.id] ?? ''])) }))
        toast.success(t('ready.rate.saved'))
      } else {
        toast.error(t(result.error))
      }
    })

  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 && <p className="rounded-2xl border border-accent/40 bg-accent-soft p-3 text-sm font-medium">{t('ready.rate.pickOne')}</p>}
      <ReadyCanvas width={width} height={height} build={build} logoUrl={brand.logoUrl} fileName={readyFileName(shopName, 'rate-card', 'jpg')} label={t('ready.rate.alt')} onFile={setFile} className="mx-auto max-w-sm" />

      <SizeChips value={size} onChange={setSize} />
      <div role="group" aria-label={t('ready.rate.titleLabel')} className="flex flex-wrap gap-2">
        {RATE_CARD_TITLES.map((key) => (
          <Chip key={key} selected={title === key} onClick={() => setTitle(key)}>
            {t(`ready.rate.heading.${key}` as MessageKey)}
          </Chip>
        ))}
      </div>

      {changed.length > 0 && <p className="rounded-2xl border border-accent/40 bg-accent-soft p-3 text-sm font-medium text-accent-ink">{t('ready.rate.unsaved')}</p>}
      <ShareImageActions file={rows.length > 0 ? file : null} />

      <section aria-labelledby="rate-items" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="rate-items" className="font-display text-lg font-bold">
            {t('ready.rate.itemsTitle')}
          </h2>
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {t('ready.rate.count', { n: rows.length, max: RATE_CARD_MAX_ITEMS })}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">{t('ready.rate.itemsHelp')}</p>
        <ul className="flex flex-col divide-y divide-border">
          {current.map((item) => {
            const ticked = selected.includes(item.id)
            const full = !ticked && selected.length >= RATE_CARD_MAX_ITEMS
            const noPrice = !item.price.trim()
            return (
              <li key={item.id} className="flex items-center gap-3 py-2">
                <label className={cn('flex min-h-11 min-w-0 flex-1 items-center gap-3', (noPrice || full) && 'opacity-70')}>
                  <Checkbox checked={ticked} disabled={noPrice || full} onChange={() => toggle(item.id)} />
                  <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                </label>
                <Input
                  aria-label={t('ready.rate.priceLabel', { name: item.name })}
                  value={item.price}
                  onChange={(e) => setPrice(item.id, e.target.value)}
                  maxLength={OFFERING_PRICE_MAX}
                  placeholder={t('ready.rate.pricePlaceholder')}
                  className="w-36 shrink-0"
                />
              </li>
            )
          })}
        </ul>
        {selected.length >= RATE_CARD_MAX_ITEMS && <p className="text-xs text-muted-foreground">{t('ready.rate.full', { max: RATE_CARD_MAX_ITEMS })}</p>}
        <Button size="lg" className="w-full rounded-2xl" onClick={save} disabled={saving || changed.length === 0}>
          {saving ? <Loader2 aria-hidden className="size-5 animate-spin" /> : <Save aria-hidden className="size-5" />}
          {t('ready.rate.save')}
        </Button>
        <Link href={offeringsHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
          <Pencil aria-hidden className="size-5" />
          {t('ready.rate.editList')}
        </Link>
      </section>
    </div>
  )
}
