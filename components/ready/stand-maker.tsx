'use client'

import { Check, Printer } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import { A4Sheet, ReadyCanvas, type BuildLayout } from '@/components/ready/ready-canvas'
import { ShareImageActions } from '@/components/ready/share-image-actions'
import { buttonVariants } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { QR_PRINT_SIZE } from '@/lib/config/ready'
import type { ReadyBrand } from '@/lib/data/ready'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import type { MeasureText } from '@/lib/media/poster-layout'
import { readyFileName } from '@/lib/ready/facts'
import { layoutQrStand } from '@/lib/ready/layouts'
import { chosenBlocks, standPrintHref, type QrStand, type StandKind } from '@/lib/ready/stand'
import { qrMatrix } from '@/lib/setup/qr'
import { cn } from '@/lib/utils/cn'

function useStandLayout(stand: QrStand, chosen: readonly StandKind[], brand: ReadyBrand): BuildLayout {
  const blocks = useMemo(() => chosenBlocks(stand, chosen).map((block) => ({ ...block, qr: qrMatrix(block.link) })), [stand, chosen])
  return useCallback(
    (measure: MeasureText, hasLogo: boolean) =>
      layoutQrStand({
        width: QR_PRINT_SIZE.width,
        height: QR_PRINT_SIZE.height,
        shopName: stand.shopName,
        heading: stand.heading,
        blocks,
        footerLine: stand.footerLine,
        colors: brand.colors,
        hasLogo,
        measure,
      }),
    [stand, blocks, brand.colors],
  )
}

/**
 * "QR स्टँड" (competitor features stage 24): the shop's QR codes on one A4 sheet, drawn on this phone from the saved
 * details. The owner picks which QR codes to keep (at least one), then shares, downloads or prints it.
 */
export function StandMaker({ stand, brand }: { stand: QrStand; brand: ReadyBrand }) {
  const { t } = useI18n()
  const [chosen, setChosen] = useState<StandKind[]>(() => stand.blocks.map((block) => block.kind))
  const [file, setFile] = useState<File | null>(null)
  const build = useStandLayout(stand, chosen, brand)

  function toggle(kind: StandKind) {
    setChosen((current) => {
      if (!current.includes(kind)) return [...current, kind]
      // At least one QR stays on the sheet.
      return current.length > 1 ? current.filter((k) => k !== kind) : current
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {stand.blocks.length > 1 && (
        <div role="group" aria-labelledby="stand-choose" className="flex flex-col gap-2">
          <p id="stand-choose" className="text-sm font-semibold">
            {t('ready.stand.choose')}
          </p>
          <div className="flex flex-wrap gap-2">
            {stand.blocks.map((block) => {
              const on = chosen.includes(block.kind)
              return (
                <Chip key={block.kind} selected={on} onClick={() => toggle(block.kind)}>
                  {on && <Check aria-hidden className="size-4" />}
                  {t(`ready.stand.kind.${block.kind}` as MessageKey)}
                </Chip>
              )
            })}
          </div>
          <p className="text-xs text-muted-foreground">{t('ready.stand.keepOne')}</p>
        </div>
      )}
      <ReadyCanvas
        width={QR_PRINT_SIZE.width}
        height={QR_PRINT_SIZE.height}
        build={build}
        logoUrl={brand.logoUrl}
        fileName={readyFileName(stand.shopName, 'qr-stand', 'png')}
        type="image/png"
        label={t('ready.stand.alt', { shop: stand.shopName })}
        onFile={setFile}
        className="mx-auto max-w-sm"
      />
      <Link href={standPrintHref(chosen)} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl px-3')}>
        <Printer aria-hidden className="size-5" />
        {t('ready.stand.print')}
      </Link>
      <ShareImageActions file={file} />
    </div>
  )
}

/** The chosen QR codes on one A4 page, for the print menu. */
export function StandSheet({ stand, chosen, brand }: { stand: QrStand; chosen: StandKind[]; brand: ReadyBrand }) {
  const { t } = useI18n()
  const build = useStandLayout(stand, chosen, brand)
  return <A4Sheet build={build} logoUrl={brand.logoUrl} alt={t('ready.stand.alt', { shop: stand.shopName })} preparing={t('ready.share.preparing')} />
}
