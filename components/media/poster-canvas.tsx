'use client'

import { useEffect, useRef, useState, type Ref } from 'react'
import { ASPECT_RATIOS, type AspectRatio } from '@/lib/config/media'
import { getPosterLayout } from '@/lib/config/poster-templates'
import { brandedLayout } from '@/lib/media/poster-brand'
import { layoutPoster, POSTER_FONT_FAMILY, type Fill, type PosterLayoutResult, type PosterTexts } from '@/lib/media/poster-layout'
import { cn } from '@/lib/utils/cn'

/*
 * Draws a template poster on a full-size <canvas> (e.g. 1080×1350). The same canvas is
 * the preview (scaled down with CSS) and the export, so what the owner sees is exactly
 * what is saved. The browser shapes Marathi/Hindi text correctly.
 */

const font = (size: number, weight: number) => `${weight} ${Math.round(size)}px ${POSTER_FONT_FAMILY}`

/** The owner's Brand Kit for a poster: their two colours and (optionally) a signed link to their logo. */
export interface PosterBrandOptions {
  primary: string
  accent: string
  logoUrl: string | null
}

const layoutFor = (template: string, brand: PosterBrandOptions | null | undefined) =>
  brand ? brandedLayout(getPosterLayout(template), brand) : getPosterLayout(template)

function fillStyle(ctx: CanvasRenderingContext2D, fill: Fill, y: number, h: number): string | CanvasGradient {
  if (typeof fill === 'string') return fill
  const gradient = ctx.createLinearGradient(0, y, 0, y + h)
  gradient.addColorStop(0, fill.from)
  gradient.addColorStop(1, fill.to)
  return gradient
}

function drawCover(ctx: CanvasRenderingContext2D, image: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.width, h / image.height)
  const sw = w / scale
  const sh = h / scale
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h)
}

function drawContain(ctx: CanvasRenderingContext2D, image: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const scale = Math.min(w / image.width, h / image.height)
  const dw = image.width * scale
  const dh = image.height * scale
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
}

export function drawPoster(ctx: CanvasRenderingContext2D, result: PosterLayoutResult, image: HTMLImageElement | null, logo: HTMLImageElement | null = null) {
  ctx.clearRect(0, 0, result.width, result.height)
  for (const op of result.ops) {
    ctx.save()
    if ('alpha' in op && op.alpha !== undefined) ctx.globalAlpha = op.alpha
    switch (op.kind) {
      case 'rect':
        ctx.beginPath()
        if (op.radius) ctx.roundRect(op.x, op.y, op.w, op.h, op.radius)
        else ctx.rect(op.x, op.y, op.w, op.h)
        if (op.fill) {
          ctx.fillStyle = fillStyle(ctx, op.fill, op.y, op.h)
          ctx.fill()
        }
        if (op.stroke) {
          ctx.strokeStyle = op.stroke
          ctx.lineWidth = op.lineWidth ?? 4
          ctx.stroke()
        }
        break
      case 'circle':
        ctx.beginPath()
        ctx.arc(op.cx, op.cy, op.r, 0, Math.PI * 2)
        ctx.fillStyle = op.fill
        ctx.fill()
        break
      case 'polygon':
        ctx.beginPath()
        op.points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
        ctx.closePath()
        ctx.fillStyle = op.fill
        ctx.fill()
        break
      case 'photo':
        if (image) {
          ctx.beginPath()
          ctx.rect(op.x, op.y, op.w, op.h)
          ctx.clip()
          drawCover(ctx, image, op.x, op.y, op.w, op.h)
        }
        break
      case 'logo':
        if (logo) {
          ctx.beginPath()
          ctx.roundRect(op.x, op.y, op.w, op.h, op.radius)
          ctx.fillStyle = op.bg
          ctx.fill()
          const inset = op.w * 0.1
          drawContain(ctx, logo, op.x + inset, op.y + inset, op.w - inset * 2, op.h - inset * 2)
        }
        break
      case 'shade': {
        const gradient = ctx.createLinearGradient(0, op.y, 0, op.y + op.h)
        gradient.addColorStop(0, 'rgba(0,0,0,0)')
        gradient.addColorStop(1, 'rgba(0,0,0,0.78)')
        ctx.fillStyle = gradient
        ctx.fillRect(op.x, op.y, op.w, op.h)
        break
      }
      case 'text':
        ctx.font = font(op.size, op.weight)
        ctx.fillStyle = op.color
        ctx.textAlign = op.align
        ctx.textBaseline = 'top'
        op.lines.forEach((line, i) => {
          ctx.fillText(line, op.x, op.y + i * op.size * op.lineHeight + (op.size * (op.lineHeight - 1)) / 2)
        })
        break
    }
    ctx.restore()
  }
}

/** Load a picture so it can be drawn and exported (signed storage URLs allow CORS). */
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Image failed to load'))
    image.src = url
  })
}

/**
 * Draw a poster at full size on a new canvas, outside the page (carousel slides are exported one after another
 * with exactly the drawing code of the preview).
 */
export async function renderPoster(
  template: string,
  aspectRatio: AspectRatio,
  texts: PosterTexts,
  imageUrl: string | null,
  brand: PosterBrandOptions | null = null,
): Promise<HTMLCanvasElement> {
  await document.fonts.ready
  const { width, height } = ASPECT_RATIOS[aspectRatio]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  const image = imageUrl ? await loadImage(imageUrl) : null
  // A logo that cannot be loaded is left out (the poster is still the owner's).
  const logo = brand?.logoUrl ? await loadImage(brand.logoUrl).catch(() => null) : null
  const result = layoutPoster({
    layout: layoutFor(template, brand),
    width,
    height,
    texts,
    hasPhoto: Boolean(image),
    hasLogo: Boolean(logo),
    measure: (text, size, weight) => {
      ctx.font = font(size, weight)
      return ctx.measureText(text).width
    },
  })
  drawPoster(ctx, result, image, logo)
  return canvas
}

interface PosterCanvasProps {
  template: string
  aspectRatio: AspectRatio
  texts: PosterTexts
  imageUrl: string | null
  className?: string
  ref?: Ref<HTMLCanvasElement>
  label: string
  onImageError?: () => void
  /** Draw at a fraction of full size (template thumbnails); the layout scales with the canvas. */
  scale?: number
  /** The owner's Brand Kit colours and logo (null = the template's own colours). */
  brand?: PosterBrandOptions | null
}

export function PosterCanvas({ template, aspectRatio, texts, imageUrl, className, ref, label, onImageError, scale = 1, brand = null }: PosterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [image, setImage] = useState<{ url: string; element: HTMLImageElement } | null>(null)
  // element null = the logo could not be loaded (it is left out).
  const [logo, setLogo] = useState<{ url: string; element: HTMLImageElement | null } | null>(null)
  const logoUrl = brand?.logoUrl ?? null
  const [fontsReady, setFontsReady] = useState(false)
  const full = ASPECT_RATIOS[aspectRatio]
  const width = Math.round(full.width * scale)
  const height = Math.round(full.height * scale)

  // Wait for web fonts (if any) so text is measured with the final font.
  useEffect(() => {
    let active = true
    document.fonts.ready.then(() => active && setFontsReady(true))
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!imageUrl) return
    let active = true
    loadImage(imageUrl)
      .then((element) => active && setImage({ url: imageUrl, element }))
      .catch(() => active && onImageError?.())
    return () => {
      active = false
    }
  }, [imageUrl, onImageError])

  useEffect(() => {
    if (!logoUrl) return
    let active = true
    loadImage(logoUrl)
      .then((element) => active && setLogo({ url: logoUrl, element }))
      .catch(() => active && setLogo({ url: logoUrl, element: null }))
    return () => {
      active = false
    }
  }, [logoUrl])

  const current = imageUrl && image?.url === imageUrl ? image.element : null
  const currentLogo = logoUrl && logo?.url === logoUrl ? logo.element : null
  const primary = brand?.primary ?? null
  const accent = brand?.accent ?? null

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const result = layoutPoster({
      layout: primary && accent ? brandedLayout(getPosterLayout(template), { primary, accent }) : getPosterLayout(template),
      width,
      height,
      texts,
      hasPhoto: Boolean(current),
      hasLogo: Boolean(currentLogo),
      measure: (text, size, weight) => {
        ctx.font = font(size, weight)
        return ctx.measureText(text).width
      },
    })
    drawPoster(ctx, result, current, currentLogo)
  }, [template, width, height, texts, current, currentLogo, primary, accent, fontsReady])

  return (
    <canvas
      ref={(node) => {
        canvasRef.current = node
        if (typeof ref === 'function') ref(node)
        else if (ref) ref.current = node
      }}
      width={width}
      height={height}
      role="img"
      aria-label={label}
      data-ready={(imageUrl ? Boolean(current) : true) && (logoUrl ? logo?.url === logoUrl : true)}
      className={cn('h-auto w-full rounded-xl border bg-muted shadow-sm', className)}
      style={{ aspectRatio: `${width} / ${height}` }}
    />
  )
}
