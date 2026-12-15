'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import { ReadyCanvas } from '@/components/ready/ready-canvas'
import { ShareImageActions, SizeChips } from '@/components/ready/share-image-actions'
import { buttonVariants } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { POSTER_DESIGNS, type PosterArt, type PosterDesign } from '@/lib/config/festival-posters'
import { READY_PICTURE_SIZES, type ReadyPictureSize } from '@/lib/config/ready'
import type { ReadyBrand } from '@/lib/data/ready'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import type { MeasureText } from '@/lib/media/poster-layout'
import { readyFileName } from '@/lib/ready/facts'
import { layoutFestivalPoster } from '@/lib/ready/layouts'
import { cn } from '@/lib/utils/cn'

export interface PosterChoice {
  id: string
  /** In the owner's app language ("दिवाळी", "शेतकरी दिन"). */
  label: string
  /** Short date and "आज" / "5 दिवस बाकी", in the owner's app language. */
  dateLabel: string
  when: string
  /** The picture's words in the shop's post language (owner-approved greetings). */
  title: string
  line: string
  art: PosterArt
  /** The festival offer page for this festival when it is near; otherwise null. */
  offerHref: string | null
}

/**
 * "सणांचे पोस्टर" (competitor features stage 25): one ready design per festival and special day, in three looks, with
 * the shop's name, phone/place and logo filled in. Drawn only on the phone; shared or downloaded. No AI, no credits.
 */
export function FestivalPosterMaker({
  choices,
  initialId,
  first,
  shopName,
  footerLine,
  brand,
}: {
  choices: PosterChoice[]
  initialId: string
  first: number
  shopName: string
  footerLine: string
  brand: ReadyBrand
}) {
  const { t } = useI18n()
  const [id, setId] = useState(initialId)
  const [design, setDesign] = useState<PosterDesign>('festive')
  const [size, setSize] = useState<ReadyPictureSize>('post')
  const [file, setFile] = useState<File | null>(null)
  const [showAll, setShowAll] = useState(() => choices.findIndex((c) => c.id === initialId) >= first)
  const top = useRef<HTMLDivElement>(null)
  const choice = choices.find((c) => c.id === id) ?? choices[0]
  const { width, height } = READY_PICTURE_SIZES[size]

  const build = useCallback(
    (measure: MeasureText, hasLogo: boolean) =>
      layoutFestivalPoster({ width, height, design, art: choice.art, title: choice.title, line: choice.line, brand: brand.colors, shopName, footerLine, hasLogo, measure }),
    [width, height, design, choice, brand.colors, shopName, footerLine],
  )

  const pick = (next: string) => {
    setId(next)
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const shown = showAll ? choices : choices.slice(0, first)

  return (
    <div className="flex flex-col gap-4">
      <div ref={top} className="flex scroll-mt-4 flex-col gap-1">
        <h2 className="font-display text-xl font-bold" data-testid="poster-name">
          {choice.label}
        </h2>
        <p className="text-sm text-muted-foreground">
          {choice.dateLabel} · {choice.when}
        </p>
      </div>

      <ReadyCanvas width={width} height={height} build={build} logoUrl={brand.logoUrl} fileName={readyFileName(shopName, 'festival-poster', 'jpg')} label={t('ready.fest.alt', { name: choice.label })} onFile={setFile} className="mx-auto max-w-sm" />

      <div role="group" aria-label={t('ready.fest.design')} className="flex flex-wrap gap-2">
        {POSTER_DESIGNS.map((d) => (
          <Chip key={d} selected={design === d} onClick={() => setDesign(d)}>
            {t(`ready.fest.design.${d}` as MessageKey)}
          </Chip>
        ))}
      </div>
      <SizeChips value={size} onChange={setSize} />
      <ShareImageActions file={file} />
      {choice.offerHref && (
        <Link href={choice.offerHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
          {t('ready.fest.offer')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      )}
      <p className="text-xs text-muted-foreground">{t('ready.fest.note')}</p>

      <section aria-labelledby="poster-pick" className="flex flex-col gap-3">
        <h2 id="poster-pick" className="font-display text-lg font-bold">
          {t('ready.fest.pick')}
        </h2>
        <ul className="grid grid-cols-2 gap-2" data-testid="poster-list">
          {shown.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={c.id === choice.id}
                onClick={() => pick(c.id)}
                className={cn(
                  'flex h-full min-h-16 w-full flex-col items-start gap-0.5 rounded-2xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-ring',
                  c.id === choice.id ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:border-primary',
                )}
              >
                <span className="leading-snug font-semibold">{c.label}</span>
                <span className="text-xs text-muted-foreground">
                  {c.dateLabel} · {c.when}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {choices.length > first && (
          <Chip className="self-start" onClick={() => setShowAll((v) => !v)}>
            {showAll ? t('ready.fest.showLess') : t('ready.fest.showAll', { n: choices.length })}
          </Chip>
        )}
      </section>
    </div>
  )
}
