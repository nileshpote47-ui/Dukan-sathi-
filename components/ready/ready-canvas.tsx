'use client'

import { useEffect, useRef, useState } from 'react'
import { drawPoster, loadImage } from '@/components/media/poster-canvas'
import { QR_PRINT_SIZE } from '@/lib/config/ready'
import { POSTER_FONT_FAMILY, type MeasureText, type PosterLayoutResult } from '@/lib/media/poster-layout'
import { cn } from '@/lib/utils/cn'

/*
 * Draws a ready picture (competitor features stage 2) on a full-size <canvas> with the poster drawing code. The same
 * canvas is the preview (scaled down with CSS) and the file that is shared, so the owner shares exactly what they see.
 * Nothing leaves the phone except through the owner's own share menu or download.
 */

export type BuildLayout = (measure: MeasureText, hasLogo: boolean) => PosterLayoutResult

const font = (size: number, weight: number) => `${weight} ${Math.round(size)}px ${POSTER_FONT_FAMILY}`

/** The owner's logo, loaded once: undefined while loading, null when there is none or it cannot be loaded. */
export function useLogo(url: string | null): HTMLImageElement | null | undefined {
  const [logo, setLogo] = useState<HTMLImageElement | null | undefined>(url ? undefined : null)
  useEffect(() => {
    if (!url) return
    let active = true
    loadImage(url)
      .then((image) => active && setLogo(image))
      .catch(() => active && setLogo(null))
    return () => {
      active = false
    }
  }, [url])
  return url ? logo : null
}

/** Draw a layout on `canvas` at full size (also used by the visiting-card print sheet). */
export async function drawReady(canvas: HTMLCanvasElement, width: number, height: number, build: BuildLayout, logo: HTMLImageElement | null): Promise<void> {
  await document.fonts.ready
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  const measure: MeasureText = (text, size, weight) => {
    ctx.font = font(size, weight)
    return ctx.measureText(text).width
  }
  drawPoster(ctx, build(measure, Boolean(logo)), null, logo)
}

/**
 * One A4 page with a counter QR picture (UPI, "ऑफरसाठी जोडा"), for the phone's print menu ("Save as PDF" works there
 * too). Drawn in this browser at print size; shown only while printing.
 */
export function A4Sheet({ build, logoUrl, alt, preparing }: { build: BuildLayout; logoUrl: string | null; alt: string; preparing: string }) {
  const logo = useLogo(logoUrl)
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    if (logo === undefined) return
    let active = true
    canvas.current ??= document.createElement('canvas')
    const c = canvas.current
    drawReady(c, QR_PRINT_SIZE.width, QR_PRINT_SIZE.height, build, logo)
      .then(() => active && setSrc(c.toDataURL('image/png')))
      .catch(() => active && setSrc(null))
    return () => {
      active = false
    }
  }, [build, logo])

  if (!src) return <p className="text-sm text-muted-foreground">{preparing}</p>
  return (
    // eslint-disable-next-line @next/next/no-img-element -- drawn in this browser from the shop's own details
    <img src={src} alt={alt} className="print-only print-sheet mx-auto block h-auto w-full max-w-[190mm] bg-white" />
  )
}

export function ReadyCanvas({
  width,
  height,
  build,
  logoUrl,
  fileName,
  type = 'image/jpeg',
  label,
  onFile,
  className,
}: {
  width: number
  height: number
  /** Memoise it (useCallback): the picture is drawn again whenever it changes. */
  build: BuildLayout
  logoUrl: string | null
  fileName: string
  /** JPEG for pictures to share; PNG for the visiting card (sharp text when printed). */
  type?: 'image/jpeg' | 'image/png'
  /** What the picture shows, for screen readers. */
  label: string
  /** The file to share, made after every drawing (null while it is being drawn). */
  onFile: (file: File | null) => void
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const logo = useLogo(logoUrl)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || logo === undefined) return
    let active = true
    onFile(null)
    drawReady(canvas, width, height, build, logo)
      .then(
        () =>
          new Promise<Blob | null>((resolve) => {
            canvas.toBlob(resolve, type, 0.92)
          }),
      )
      .then((blob) => {
        if (active && blob) onFile(new File([blob], fileName, { type }))
      })
      .catch(() => active && onFile(null))
    return () => {
      active = false
    }
  }, [width, height, build, logo, fileName, type, onFile])

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      width={width}
      height={height}
      style={{ aspectRatio: `${width} / ${height}` }}
      className={cn('h-auto w-full rounded-2xl border border-border bg-muted shadow-card', className)}
    />
  )
}
