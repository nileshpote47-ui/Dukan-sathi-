'use client'

import { Printer } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from 'react'
import { saveUpiIdAction } from '@/app/dashboard/ready/actions'
import { ActionError } from '@/components/billing/action-error'
import { drawReady, ReadyCanvas, useLogo, type BuildLayout } from '@/components/ready/ready-canvas'
import { ShareImageActions, SizeChips } from '@/components/ready/share-image-actions'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { READY_PICTURE_SIZES, UPI_PRINT_SIZE, type ReadyPictureSize } from '@/lib/config/ready'
import type { ReadyBrand } from '@/lib/data/ready'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import type { MeasureText } from '@/lib/media/poster-layout'
import { readyFileName } from '@/lib/ready/facts'
import { layoutUpiCard } from '@/lib/ready/layouts'
import { upiPayLink } from '@/lib/ready/upi'
import { qrMatrix } from '@/lib/setup/qr'
import { cn } from '@/lib/utils/cn'
import { decodeMessage } from '@/lib/validation/fields'

export interface UpiCardData {
  upiId: string
  shopName: string
  /** In the shop's post language (customers read it). */
  title: string
  appsLine: string
  footerLine: string
}

function useUpiLayout(card: UpiCardData, brand: ReadyBrand, width: number, height: number): BuildLayout {
  const qr = useMemo(() => qrMatrix(upiPayLink(card.upiId, card.shopName)), [card.upiId, card.shopName])
  return useCallback(
    (measure: MeasureText, hasLogo: boolean) => layoutUpiCard({ width, height, ...card, qr, colors: brand.colors, hasLogo, measure }),
    [width, height, card, qr, brand.colors],
  )
}

/** "UPI पेमेंट QR" (competitor features stage 3): drawn on this phone from the saved UPI ID; share, download or print. */
export function UpiMaker({ card, brand, printHref }: { card: UpiCardData; brand: ReadyBrand; printHref: string }) {
  const { t } = useI18n()
  const [size, setSize] = useState<ReadyPictureSize>('post')
  const [file, setFile] = useState<File | null>(null)
  const { width, height } = READY_PICTURE_SIZES[size]
  const build = useUpiLayout(card, brand, width, height)
  return (
    <div className="flex flex-col gap-4">
      <ReadyCanvas
        width={width}
        height={height}
        build={build}
        logoUrl={brand.logoUrl}
        fileName={readyFileName(card.shopName, 'upi-qr', 'png')}
        type="image/png"
        label={t('ready.upi.alt', { id: card.upiId })}
        onFile={setFile}
        className="mx-auto max-w-sm"
      />
      <SizeChips value={size} onChange={setSize} />
      <ShareImageActions file={file} />
      <Link href={printHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl px-3')}>
        <Printer aria-hidden className="size-5" />
        {t('ready.upi.print')}
      </Link>
    </div>
  )
}

/** One A4 page with the QR, for the print menu (save as PDF works there too). */
export function UpiSheet({ card, brand }: { card: UpiCardData; brand: ReadyBrand }) {
  const { t } = useI18n()
  const build = useUpiLayout(card, brand, UPI_PRINT_SIZE.width, UPI_PRINT_SIZE.height)
  const logo = useLogo(brand.logoUrl)
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    if (logo === undefined) return
    let active = true
    canvas.current ??= document.createElement('canvas')
    const c = canvas.current
    drawReady(c, UPI_PRINT_SIZE.width, UPI_PRINT_SIZE.height, build, logo)
      .then(() => active && setSrc(c.toDataURL('image/png')))
      .catch(() => active && setSrc(null))
    return () => {
      active = false
    }
  }, [build, logo])

  if (!src) return <p className="text-sm text-muted-foreground">{t('ready.share.preparing')}</p>
  return (
    // eslint-disable-next-line @next/next/no-img-element -- drawn in this browser from the shop's own UPI ID
    <img src={src} alt={t('ready.upi.alt', { id: card.upiId })} className="print-only print-sheet mx-auto block h-auto w-full max-w-[190mm] bg-white" />
  )
}

/** Save, change or remove the shop's UPI ID (checked again on the server and in the database). */
export function UpiForm({ initial }: { initial: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const id = useId()
  const [value, setValue] = useState(initial)
  const [error, setError] = useState<MessageKey | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function save(next: string) {
    startTransition(async () => {
      setError(null)
      setFieldError(null)
      const result = await saveUpiIdAction({ upiId: next })
      if (!result.ok) {
        if (result.fieldErrors?.upiId) setFieldError(result.fieldErrors.upiId)
        return setError(result.fieldErrors?.upiId ? null : result.error)
      }
      toast.success(t(result.message ?? 'ready.upi.saved'))
      if (!next) setValue('')
      router.refresh()
    })
  }

  const decoded = fieldError ? decodeMessage(fieldError) : null
  return (
    <form
      className="flex flex-col gap-3"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        save(value)
      }}
    >
      <label htmlFor={id} className="text-sm font-semibold">
        {t('ready.upi.label')}
      </label>
      <Input
        id={id}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoComplete="off"
        placeholder={t('ready.upi.placeholder')}
        aria-invalid={decoded ? true : undefined}
        aria-describedby={`${id}-hint`}
        maxLength={120}
      />
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {t('ready.upi.where')}
      </p>
      {decoded && (
        <p role="alert" className="text-sm text-destructive">
          {t(decoded.key, decoded.values)}
        </p>
      )}
      <ActionError messageKey={error} />
      <Button type="submit" size="lg" className="w-full rounded-2xl" loading={pending}>
        {t('ready.upi.save')}
      </Button>
      {initial && (
        <Button variant="ghost" className="self-start text-destructive" disabled={pending} onClick={() => save('')}>
          {t('ready.upi.remove')}
        </Button>
      )}
    </form>
  )
}
