'use client'

import { Printer } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import { A4Sheet, ReadyCanvas, type BuildLayout } from '@/components/ready/ready-canvas'
import { ShareImageActions, SizeChips } from '@/components/ready/share-image-actions'
import { buttonVariants } from '@/components/ui/button'
import { QR_PRINT_SIZE, READY_PICTURE_SIZES, type ReadyPictureSize } from '@/lib/config/ready'
import type { ReadyBrand } from '@/lib/data/ready'
import { useI18n } from '@/lib/i18n/provider'
import type { MeasureText } from '@/lib/media/poster-layout'
import { readyFileName } from '@/lib/ready/facts'
import type { JoinCard } from '@/lib/ready/join'
import { layoutQrCard } from '@/lib/ready/layouts'
import { qrMatrix } from '@/lib/setup/qr'
import { cn } from '@/lib/utils/cn'

function useJoinLayout(card: JoinCard, brand: ReadyBrand, width: number, height: number): BuildLayout {
  const qr = useMemo(() => qrMatrix(card.link), [card.link])
  return useCallback(
    (measure: MeasureText, hasLogo: boolean) =>
      layoutQrCard({
        width,
        height,
        shopName: card.shopName,
        title: card.title,
        codeLine: card.numberLine,
        helpLine: card.helpLine,
        footerLine: card.footerLine,
        qr,
        colors: brand.colors,
        hasLogo,
        measure,
      }),
    [width, height, card, qr, brand.colors],
  )
}

/**
 * "ऑफरसाठी जोडा" QR (competitor features stage 4): drawn on this phone from the shop's own number. A customer who
 * scans it gets WhatsApp with the ready message to the shop; the app sends nothing. Share, download or print on A4.
 */
export function JoinMaker({ card, brand, printHref }: { card: JoinCard; brand: ReadyBrand; printHref: string }) {
  const { t } = useI18n()
  const [size, setSize] = useState<ReadyPictureSize>('post')
  const [file, setFile] = useState<File | null>(null)
  const { width, height } = READY_PICTURE_SIZES[size]
  const build = useJoinLayout(card, brand, width, height)
  return (
    <div className="flex flex-col gap-4">
      <ReadyCanvas
        width={width}
        height={height}
        build={build}
        logoUrl={brand.logoUrl}
        fileName={readyFileName(card.shopName, 'join-qr', 'png')}
        type="image/png"
        label={t('ready.join.alt', { shop: card.shopName })}
        onFile={setFile}
        className="mx-auto max-w-sm"
      />
      <SizeChips value={size} onChange={setSize} />
      <ShareImageActions file={file} />
      <Link href={printHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl px-3')}>
        <Printer aria-hidden className="size-5" />
        {t('ready.join.print')}
      </Link>
    </div>
  )
}

/** One A4 page with the QR, for the print menu. */
export function JoinSheet({ card, brand }: { card: JoinCard; brand: ReadyBrand }) {
  const { t } = useI18n()
  const build = useJoinLayout(card, brand, QR_PRINT_SIZE.width, QR_PRINT_SIZE.height)
  return <A4Sheet build={build} logoUrl={brand.logoUrl} alt={t('ready.join.alt', { shop: card.shopName })} preparing={t('ready.share.preparing')} />
}
