'use client'

import { Printer } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { drawReady, ReadyCanvas, useLogo, type BuildLayout } from '@/components/ready/ready-canvas'
import { ShareImageActions } from '@/components/ready/share-image-actions'
import { buttonVariants } from '@/components/ui/button'
import { VISITING_CARD_MM, VISITING_CARD_SIZE, VISITING_CARDS_PER_SHEET } from '@/lib/config/ready'
import type { ReadyBrand } from '@/lib/data/ready'
import { useI18n } from '@/lib/i18n/provider'
import type { MeasureText } from '@/lib/media/poster-layout'
import { readyFileName, type VisitingCardData } from '@/lib/ready/facts'
import { layoutVisitingCard } from '@/lib/ready/layouts'
import { qrMatrix } from '@/lib/setup/qr'
import { cn } from '@/lib/utils/cn'

function useCardLayout(card: VisitingCardData, brand: ReadyBrand): BuildLayout {
  const qr = useMemo(() => (card.qrUrl ? qrMatrix(card.qrUrl) : null), [card.qrUrl])
  return useCallback(
    (measure: MeasureText, hasLogo: boolean) =>
      layoutVisitingCard({
        ...VISITING_CARD_SIZE,
        name: card.name,
        category: card.category,
        lines: card.lines,
        qr,
        qrLabel: card.qrLabel,
        colors: brand.colors,
        hasLogo,
        measure,
      }),
    [card, qr, brand.colors],
  )
}

/** The visiting card (competitor features stage 2): from the shop's saved details only; share it or print it. */
export function VisitingCardMaker({ card, brand, printHref }: { card: VisitingCardData; brand: ReadyBrand; printHref: string }) {
  const { t } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const build = useCardLayout(card, brand)
  return (
    <div className="flex flex-col gap-4">
      <ReadyCanvas
        {...VISITING_CARD_SIZE}
        build={build}
        logoUrl={brand.logoUrl}
        fileName={readyFileName(card.name, 'visiting-card', 'png')}
        type="image/png"
        label={t('ready.card.alt', { name: card.name })}
        onFile={setFile}
      />
      <ShareImageActions file={file} />
      <Link href={printHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl px-3 whitespace-nowrap')}>
        <Printer aria-hidden className="size-5" />
        {t('ready.card.print', { n: VISITING_CARDS_PER_SHEET })}
      </Link>
    </div>
  )
}

/** An A4 sheet of 10 cards (2 across, 5 down, 85 × 55 mm each) with light cut lines, for the print menu. */
export function VisitingCardSheet({ card, brand }: { card: VisitingCardData; brand: ReadyBrand }) {
  const { t } = useI18n()
  const build = useCardLayout(card, brand)
  const logo = useLogo(brand.logoUrl)
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    if (logo === undefined) return
    let active = true
    canvas.current ??= document.createElement('canvas')
    const c = canvas.current
    drawReady(c, VISITING_CARD_SIZE.width, VISITING_CARD_SIZE.height, build, logo)
      .then(() => active && setSrc(c.toDataURL('image/png')))
      .catch(() => active && setSrc(null))
    return () => {
      active = false
    }
  }, [build, logo])

  if (!src) return <p className="text-sm text-muted-foreground">{t('ready.share.preparing')}</p>
  return (
    <div
      className="print-only print-sheet mx-auto grid w-fit grid-cols-2 bg-white"
      style={{ gridTemplateColumns: `repeat(2, ${VISITING_CARD_MM.width}mm)`, gridAutoRows: `${VISITING_CARD_MM.height}mm` }}
    >
      {Array.from({ length: VISITING_CARDS_PER_SHEET }, (_, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- drawn in this browser from the shop's own details
        <img key={i} src={src} alt={i === 0 ? t('ready.card.alt', { name: card.name }) : ''} className="h-full w-full border border-dashed border-[#9ca3af]" />
      ))}
    </div>
  )
}
