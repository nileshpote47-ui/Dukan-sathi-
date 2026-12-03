import { REEL_VIDEO } from '@/lib/config/media'
import { POSTER_FONT_FAMILY } from '@/lib/media/poster-layout'
import { fitText, frameAt, graphemes, typedCount, typedPerLine, type ReelTimeline } from '@/lib/media/reel-timeline'

/*
 * One frame of a reel (720×1280), drawn on a canvas. Shared by the live preview on the storyboard page and the MP4
 * renderer, so what the owner previews is exactly what gets posted:
 * - background: the scene's picture or AI clip, else the shop's own photos (slow zoom and drift), else a moving
 *   brand gradient;
 * - top: progress bars and the shop name;
 * - middle: the on-screen text, large, typed letter by letter on brand-coloured strips (readable over any photo).
 */

export const REEL_FONT = `"Mukta", ${POSTER_FONT_FAMILY}`
const { width: W, height: H } = REEL_VIDEO

export type ReelSource = ImageBitmap | HTMLImageElement | HTMLVideoElement

const sizeOf = (source: ReelSource) =>
  source instanceof HTMLVideoElement
    ? { w: source.videoWidth, h: source.videoHeight }
    : source instanceof HTMLImageElement
      ? { w: source.naturalWidth, h: source.naturalHeight }
      : { w: source.width, h: source.height }

/** A source that can be drawn now (loaded, with a size). */
export function isDrawable(source: ReelSource | undefined): source is ReelSource {
  if (!source) return false
  if (source instanceof HTMLVideoElement) return source.readyState >= 2 && source.videoWidth > 0
  if (source instanceof HTMLImageElement) return source.complete && source.naturalWidth > 0
  return source.width > 0
}

function drawCover(ctx: CanvasRenderingContext2D, source: ReelSource, zoom: number, driftX: number) {
  const { w: sw, h: sh } = sizeOf(source)
  const scale = Math.max(W / sw, H / sh) * zoom
  const w = sw * scale
  const h = sh * scale
  // Drift stays inside the zoomed margin so no edge ever shows.
  const room = Math.max(0, (w - W) / 2)
  ctx.drawImage(source, (W - w) / 2 + Math.max(-room, Math.min(room, driftX)), (H - h) / 2, w, h)
}

function drawBackground(ctx: CanvasRenderingContext2D, source: ReelSource | undefined, local: number, index: number, t: number) {
  if (source) {
    // Photos move slowly (zoom in, drifting left or right in turn); AI clips already move.
    if (source instanceof HTMLVideoElement) drawCover(ctx, source, 1, 0)
    else drawCover(ctx, source, 1.06 + 0.1 * local, (index % 2 ? 1 : -1) * 36 * (local - 0.5))
  } else {
    const bg = ctx.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#0f766e')
    bg.addColorStop(1, '#0f172a')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    // Two soft lights drifting, so a reel without photos still feels like a video.
    for (const [x, y, r, color] of [
      [W * (0.25 + 0.15 * Math.sin(t * 0.5)), H * (0.25 + 0.05 * Math.cos(t * 0.4)), W * 0.7, 'rgba(45,212,191,0.35)'],
      [W * (0.8 - 0.15 * Math.cos(t * 0.35)), H * (0.75 + 0.05 * Math.sin(t * 0.45)), W * 0.8, 'rgba(250,204,21,0.18)'],
    ] as const) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r)
      glow.addColorStop(0, color)
      glow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)
    }
  }
  // Darker edges for the bars, the shop name and the app's own buttons at the bottom.
  const shade = ctx.createLinearGradient(0, 0, 0, H)
  shade.addColorStop(0, 'rgba(0,0,0,0.45)')
  shade.addColorStop(0.2, 'rgba(0,0,0,0.05)')
  shade.addColorStop(0.7, 'rgba(0,0,0,0.05)')
  shade.addColorStop(1, 'rgba(0,0,0,0.55)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, W, H)
}

/** The scene text in the middle of the frame: big, typed letter by letter, each line on a brand-coloured strip. */
function drawText(ctx: CanvasRenderingContext2D, text: string, timing: { seconds: number; sceneSeconds: number } | null, t: number) {
  const trimmed = text.trim()
  if (!trimmed) return
  const fitted = fitText(trimmed, W - 150, 6, { max: 80, min: 44 }, (s, size) => {
    ctx.font = `700 ${size}px ${REEL_FONT}`
    return ctx.measureText(s).width
  })
  ctx.font = `700 ${fitted.size}px ${REEL_FONT}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const lineHeight = Math.round(fitted.size * 1.42)
  const top = H * 0.46 - (fitted.lines.length * lineHeight) / 2
  const total = fitted.lines.reduce((n, line) => n + graphemes(line).length, 0)
  const typed = timing ? typedCount(total, timing.seconds, timing.sceneSeconds) : total
  const shown = typedPerLine(fitted.lines, typed)
  const typing = typed < total
  const padX = Math.round(fitted.size * 0.32)

  fitted.lines.forEach((line, i) => {
    const count = shown[i]
    if (count <= 0) return
    // Lines keep their final (centred) place while they are typed, so nothing jumps.
    const x = W / 2 - ctx.measureText(line).width / 2
    const y = top + i * lineHeight + lineHeight / 2
    const part = count >= graphemes(line).length ? line : graphemes(line).slice(0, count).join('')
    const width = ctx.measureText(part).width
    ctx.fillStyle = 'rgba(15,118,110,0.92)'
    ctx.beginPath()
    ctx.roundRect(x - padX, y - lineHeight * 0.44, width + padX * 2, lineHeight * 0.88, 14)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.fillText(part, x, y + fitted.size * 0.04)
    // A blinking cursor after the last typed letter.
    const last = shown.findLastIndex((n) => n > 0)
    if (typing && i === last && Math.floor(t * 3) % 2 === 0) ctx.fillRect(x + width + 6, y - fitted.size * 0.42, 5, fitted.size * 0.84)
  })
}

function drawChrome(ctx: CanvasRenderingContext2D, count: number, index: number, local: number, businessName: string) {
  // Progress bars (one per scene).
  const gap = 8
  const barWidth = (W - 48 - gap * (count - 1)) / count
  for (let i = 0; i < count; i++) {
    const x = 24 + i * (barWidth + gap)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.beginPath()
    ctx.roundRect(x, 28, barWidth, 6, 3)
    ctx.fill()
    const filled = i < index ? 1 : i > index ? 0 : local
    if (filled > 0) {
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.roundRect(x, 28, barWidth * filled, 6, 3)
      ctx.fill()
    }
  }
  // Shop name on a pill under the bars.
  const name = businessName.trim()
  if (!name) return
  ctx.font = `700 30px ${REEL_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const width = Math.min(W - 96, ctx.measureText(name).width + 48)
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.beginPath()
  ctx.roundRect(W / 2 - width / 2, 58, width, 54, 27)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fillText(name, W / 2, 86, W - 140)
}

export interface ReelFrameInput {
  timeline: ReelTimeline
  /** Seconds from the start of the reel. */
  t: number
  /** The picture behind each timeline scene (see sceneBackgrounds), and the loaded sources by asset id. */
  backgrounds: (string | null)[]
  sources: Map<string, ReelSource>
  businessName: string
  /** false = show every text in full (a still preview). */
  typing?: boolean
}

/** Draw the frame at time t. AI clips must already be at the right moment (the renderer seeks them). */
export function drawReelFrame(ctx: CanvasRenderingContext2D, { timeline, t, backgrounds, sources, businessName, typing = true }: ReelFrameInput) {
  const { index, local, length, fadeIn } = frameAt(timeline, t)
  const source = (i: number) => {
    const id = backgrounds[i]
    const s = id ? sources.get(id) : undefined
    return isDrawable(s) ? s : undefined
  }
  const scene = (i: number, localFraction: number, sceneSeconds: number) => {
    drawBackground(ctx, source(i), localFraction, i, t)
    drawText(ctx, timeline.scenes[i].scene.on_screen_text, typing ? { seconds: localFraction * sceneSeconds, sceneSeconds } : null, t)
  }
  ctx.globalAlpha = 1
  scene(index, local, length)
  if (fadeIn > 0 && timeline.scenes[index + 1]) {
    ctx.globalAlpha = fadeIn
    const next = timeline.scenes[index + 1]
    scene(index + 1, 0, next.end - next.start)
    ctx.globalAlpha = 1
  }
  drawChrome(ctx, timeline.scenes.length, index, local, businessName)
}
