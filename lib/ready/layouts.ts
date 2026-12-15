import { textOn } from '@/lib/config/brand-kit'
import { contrastRatio, mixColors } from '@/lib/media/poster-brand'
import { clampLines, wrapText, type MeasureText, type PosterLayoutResult, type PosterOp } from '@/lib/media/poster-layout'
import type { PosterArt, PosterDesign } from '@/lib/config/festival-posters'
import { decorOps, motifOps } from '@/lib/ready/festival-art'
import type { QrMatrix } from '@/lib/setup/qr'

/*
 * Layouts of the ready pictures (competitor features stage 2): the rate card, the greeting and the visiting card.
 * Pure: given the size, the owner's own words and a text-measuring function, they return the same drawing operations
 * the poster code draws (components/media/poster-canvas.tsx → drawPoster), so the browser shapes Marathi/Hindi and unit
 * tests use a fake measure. Every word comes from the shop's saved details or an owner-approved greeting line.
 */

export interface ReadyColors {
  primary: string
  accent: string
}

const INK = '#17201c'
const MUTED = '#4b5651'
const WHITE = '#ffffff'

/** Text in the shop's main colour on white, unless that colour is too light to read there. */
const strongOnPaper = (primary: string) => (contrastRatio(primary, WHITE) >= 4.5 ? primary : INK)

/** One line, cut with an ellipsis when it does not fit. */
function oneLine(text: string, maxWidth: number, size: number, weight: number, measure: MeasureText): string {
  const lines = wrapText(text, maxWidth, size, weight, measure)
  return clampLines(lines, 1, maxWidth, size, weight, measure)[0] ?? ''
}

/** The largest size from `size` down to `min` at which the text fits on one line. */
function fitSize(text: string, maxWidth: number, size: number, min: number, weight: number, measure: MeasureText): number {
  let s = size
  while (s > min && measure(text, s, weight) > maxWidth) s = Math.max(min, s * 0.92)
  return s
}

/** Wrapped text, trying smaller sizes until it fits in `maxLines` (the last size cuts with an ellipsis). */
function fitBlock(text: string, maxWidth: number, sizes: number[], weight: number, maxLines: number, measure: MeasureText): { lines: string[]; size: number } {
  for (const size of sizes) {
    const lines = wrapText(text, maxWidth, size, weight, measure)
    if (lines.length <= maxLines) return { lines, size }
  }
  const size = sizes[sizes.length - 1]
  return { lines: clampLines(wrapText(text, maxWidth, size, weight, measure), maxLines, maxWidth, size, weight, measure), size }
}

/** The footer band: shop name, one line (phone/place) and the logo at the right end. Returns where it starts. */
function footerBand(
  ops: PosterOp[],
  input: { W: number; H: number; u: number; fill: string; shopName: string; footerLine: string; hasLogo: boolean; measure: MeasureText },
): number {
  const { W, H, u, fill, shopName, footerLine, hasLogo, measure } = input
  const pad = 6 * u
  const nameSize = 4.6 * u
  const lineSize = 3.2 * u
  const hasLine = Boolean(footerLine.trim())
  const footerH = pad * 0.8 + nameSize * 1.25 + (hasLine ? lineSize * 1.4 : 0) + pad * 0.7
  const top = H - footerH
  const ink = textOn(fill)
  ops.push({ kind: 'rect', x: 0, y: top, w: W, h: footerH, fill })
  const logoSize = hasLogo ? Math.min(footerH - pad * 0.5, 16 * u) : 0
  if (hasLogo) ops.push({ kind: 'logo', x: W - pad * 0.75 - logoSize, y: top + (footerH - logoSize) / 2, w: logoSize, h: logoSize, radius: logoSize * 0.18, bg: WHITE })
  const right = hasLogo ? W - pad * 0.75 - logoSize - pad * 0.5 : W - pad
  const maxWidth = right - pad
  ops.push({ kind: 'text', lines: [oneLine(shopName, maxWidth, nameSize, 800, measure)], x: pad, y: top + pad * 0.8, size: nameSize, lineHeight: 1.25, weight: 800, color: ink, align: 'left' })
  if (hasLine) {
    ops.push({
      kind: 'text',
      lines: [oneLine(footerLine, maxWidth, lineSize, 500, measure)],
      x: pad,
      y: top + pad * 0.8 + nameSize * 1.25,
      size: lineSize,
      lineHeight: 1.4,
      weight: 500,
      color: ink,
      align: 'left',
    })
  }
  return top
}

export interface RateRow {
  name: string
  /** The owner's own words, e.g. "₹40 / किलो". */
  price: string
}

/** "दरपत्रक" / "आजचे भाव": a heading (with today's date), one row per product (name left, price right), the footer. */
export function layoutRateCard(input: {
  width: number
  height: number
  title: string
  dateText: string | null
  rows: RateRow[]
  shopName: string
  footerLine: string
  colors: ReadyColors
  hasLogo: boolean
  measure: MeasureText
}): PosterLayoutResult {
  const { width: W, height: H, colors, measure } = input
  const u = W / 100
  const pad = 6 * u
  const ops: PosterOp[] = []
  const tint = mixColors(colors.primary, WHITE, 0.9)
  ops.push({ kind: 'rect', x: 0, y: 0, w: W, h: H, fill: { from: WHITE, to: tint } })

  // Heading band in the shop's main colour.
  const headInk = textOn(colors.primary)
  const title = fitBlock(input.title, W - pad * 2, [8.4 * u, 7 * u, 6 * u], 800, 2, measure)
  const dateSize = 3.8 * u
  const titleH = title.lines.length * title.size * 1.2
  const headH = pad * 0.9 + titleH + (input.dateText ? dateSize * 1.6 : 0) + pad * 0.8
  ops.push({ kind: 'rect', x: 0, y: 0, w: W, h: headH, fill: { from: colors.primary, to: mixColors(colors.primary, '#000000', 0.3) } })
  ops.push({ kind: 'text', lines: title.lines, x: W / 2, y: pad * 0.9, size: title.size, lineHeight: 1.2, weight: 800, color: headInk, align: 'center' })
  if (input.dateText) {
    ops.push({ kind: 'text', lines: [oneLine(input.dateText, W - pad * 2, dateSize, 600, measure)], x: W / 2, y: pad * 0.9 + titleH + dateSize * 0.3, size: dateSize, lineHeight: 1.3, weight: 600, color: headInk, align: 'center' })
  }
  const stripH = 1.4 * u
  ops.push({ kind: 'rect', x: 0, y: headH, w: W, h: stripH, fill: colors.accent })

  const footerTop = footerBand(ops, { W, H, u, fill: colors.primary, shopName: input.shopName, footerLine: input.footerLine, hasLogo: input.hasLogo, measure })

  // Rows, centred between the heading and the footer.
  const rows = input.rows
  const n = rows.length
  if (n === 0) return { width: W, height: H, ops }
  const top = headH + stripH + 4 * u
  const areaH = footerTop - 4 * u - top
  const gap = 1.2 * u
  const rowH = Math.min((areaH - gap * (n - 1)) / n, 12 * u)
  const size = Math.min(Math.max(rowH * 0.4, 3.2 * u), 5.2 * u)
  const blockH = n * rowH + (n - 1) * gap
  const inner = W - pad * 2 - 4 * u
  const priceColor = strongOnPaper(colors.primary)
  const lh = 1.25
  let y = top + Math.max(0, (areaH - blockH) / 2)
  rows.forEach((row, i) => {
    ops.push({ kind: 'rect', x: pad, y, w: W - pad * 2, h: rowH, radius: 1.6 * u, fill: i % 2 === 0 ? mixColors(colors.primary, WHITE, 0.86) : WHITE })
    const priceMax = inner * 0.45
    const priceSize = fitSize(row.price, priceMax, size, size * 0.7, 800, measure)
    const price = oneLine(row.price, priceMax, priceSize, 800, measure)
    const priceW = measure(price, priceSize, 800)
    ops.push({ kind: 'text', lines: [price], x: W - pad - 2 * u, y: y + (rowH - priceSize * lh) / 2, size: priceSize, lineHeight: lh, weight: 800, color: priceColor, align: 'right' })
    const nameMax = inner - priceW - 3 * u
    ops.push({ kind: 'text', lines: [oneLine(row.name, nameMax, size, 600, measure)], x: pad + 2 * u, y: y + (rowH - size * lh) / 2, size, lineHeight: lh, weight: 600, color: INK, align: 'left' })
    y += rowH + gap
  })
  return { width: W, height: H, ops }
}

/** A greeting: a big title ("शुभ सकाळ", "दिवाळीच्या हार्दिक शुभेच्छा!"), one line, the shop's footer. */
export function layoutGreeting(input: {
  width: number
  height: number
  title: string
  line: string
  /** A sun on good-morning greetings. */
  morning: boolean
  shopName: string
  footerLine: string
  colors: ReadyColors
  hasLogo: boolean
  measure: MeasureText
}): PosterLayoutResult {
  const { width: W, height: H, colors, measure } = input
  const u = W / 100
  const pad = 7 * u
  const ops: PosterOp[] = []
  const bottom = mixColors(colors.primary, '#000000', 0.4)
  ops.push({ kind: 'rect', x: 0, y: 0, w: W, h: H, fill: { from: colors.primary, to: bottom } })
  ops.push({ kind: 'circle', cx: W * 0.92, cy: H * 0.1, r: W * 0.42, fill: colors.accent, alpha: 0.14 })
  ops.push({ kind: 'circle', cx: W * 0.05, cy: H * 0.78, r: W * 0.3, fill: colors.accent, alpha: 0.1 })

  const footerTop = footerBand(ops, { W, H, u, fill: colors.accent, shopName: input.shopName, footerLine: input.footerLine, hasLogo: input.hasLogo, measure })

  const ink = textOn(colors.primary)
  // The title in the second colour when it reads well on the main colour, else in plain white/ink.
  const titleColor = contrastRatio(colors.accent, colors.primary) >= 3 && contrastRatio(colors.accent, bottom) >= 3 ? colors.accent : ink
  let contentTop = pad
  if (input.morning) {
    const r = 8 * u
    const cy = pad + 13 * u
    ops.push({ kind: 'circle', cx: W / 2, cy, r: r * 1.7, fill: colors.accent, alpha: 0.22 })
    ops.push({ kind: 'circle', cx: W / 2, cy, r, fill: colors.accent, alpha: 0.95 })
    contentTop = cy + r * 1.7 + 3 * u
  }
  const maxWidth = W - pad * 2
  const title = fitBlock(input.title, maxWidth, [10 * u, 8.5 * u, 7 * u], 800, 3, measure)
  const line = fitBlock(input.line, maxWidth, [5.4 * u, 4.6 * u], 600, 6, measure)
  const titleH = title.lines.length * title.size * 1.2
  const dividerH = 0.9 * u
  const lineH = line.lines.length * line.size * 1.4
  const blockH = titleH + 4 * u + dividerH + 4 * u + lineH
  const areaH = footerTop - pad - contentTop
  let y = contentTop + Math.max(0, (areaH - blockH) / 2)
  ops.push({ kind: 'text', lines: title.lines, x: W / 2, y, size: title.size, lineHeight: 1.2, weight: 800, color: titleColor, align: 'center' })
  y += titleH + 4 * u
  ops.push({ kind: 'rect', x: W / 2 - 9 * u, y, w: 18 * u, h: dividerH, radius: dividerH / 2, fill: colors.accent })
  y += dividerH + 4 * u
  ops.push({ kind: 'text', lines: line.lines, x: W / 2, y, size: line.size, lineHeight: 1.4, weight: 600, color: ink, align: 'center' })
  return { width: W, height: H, ops }
}

export interface CardLine {
  label: string
  value: string
  /** Address: two lines; the rest one. */
  maxLines?: number
}

/** Dark squares of a QR code as rectangles (one per run of dark squares in a row), inside a white box. */
export function qrOps(qr: QrMatrix, x: number, y: number, size: number, color = '#111111'): PosterOp[] {
  const quiet = 2
  const cell = size / (qr.size + quiet * 2)
  const ops: PosterOp[] = [{ kind: 'rect', x, y, w: size, h: size, fill: WHITE }]
  for (let row = 0; row < qr.size; row++) {
    let start = -1
    for (let col = 0; col <= qr.size; col++) {
      const dark = col < qr.size && qr.dark(row, col)
      if (dark && start < 0) start = col
      if (!dark && start >= 0) {
        // A hair wider and taller than the cell, so no light seams show between squares.
        ops.push({ kind: 'rect', x: x + (start + quiet) * cell, y: y + (row + quiet) * cell, w: (col - start) * cell + 0.5, h: cell + 0.5, fill: color })
        start = -1
      }
    }
  }
  return ops
}

/** The visiting card (85 × 55 mm): logo, name and type at the top, phone/WhatsApp/address, QR at the right. */
export function layoutVisitingCard(input: {
  width: number
  height: number
  name: string
  category: string | null
  lines: CardLine[]
  qr: QrMatrix | null
  qrLabel: string | null
  colors: ReadyColors
  hasLogo: boolean
  measure: MeasureText
}): PosterLayoutResult {
  const { width: W, height: H, colors, measure } = input
  const u = H / 100
  const pad = 7 * u
  const ops: PosterOp[] = []
  ops.push({ kind: 'rect', x: 0, y: 0, w: W, h: H, fill: WHITE })
  const bandH = 5 * u
  const stripH = 1.2 * u
  ops.push({ kind: 'rect', x: 0, y: H - bandH - stripH, w: W, h: stripH, fill: colors.accent })
  ops.push({ kind: 'rect', x: 0, y: H - bandH, w: W, h: bandH, fill: colors.primary })

  // QR at the right, with what it opens written under it.
  const qrSize = 40 * u
  let right = W - pad
  if (input.qr) {
    const qx = W - pad - qrSize
    ops.push(...qrOps(input.qr, qx, pad, qrSize))
    if (input.qrLabel) {
      const labelSize = 3.6 * u
      ops.push({ kind: 'text', lines: [oneLine(input.qrLabel, qrSize + 4 * u, labelSize, 600, measure)], x: qx + qrSize / 2, y: pad + qrSize + 1.2 * u, size: labelSize, lineHeight: 1.3, weight: 600, color: MUTED, align: 'center' })
    }
    right = qx - 5 * u
  }

  // Logo and name.
  const strong = strongOnPaper(colors.primary)
  const logoSize = input.hasLogo ? 24 * u : 0
  if (input.hasLogo) {
    ops.push({ kind: 'rect', x: pad, y: pad, w: logoSize, h: logoSize, radius: 4 * u, fill: WHITE, stroke: mixColors(colors.primary, WHITE, 0.75), lineWidth: 0.4 * u })
    ops.push({ kind: 'logo', x: pad, y: pad, w: logoSize, h: logoSize, radius: 4 * u, bg: WHITE })
  }
  const nameX = input.hasLogo ? pad + logoSize + 4 * u : pad
  const name = fitBlock(input.name, right - nameX, [9 * u, 7.6 * u, 6.4 * u], 800, 2, measure)
  ops.push({ kind: 'text', lines: name.lines, x: nameX, y: pad, size: name.size, lineHeight: 1.15, weight: 800, color: strong, align: 'left' })
  let headBottom = pad + name.lines.length * name.size * 1.15
  if (input.category) {
    const catSize = 4.4 * u
    ops.push({ kind: 'text', lines: [oneLine(input.category, right - nameX, catSize, 600, measure)], x: nameX, y: headBottom + 0.6 * u, size: catSize, lineHeight: 1.3, weight: 600, color: MUTED, align: 'left' })
    headBottom += 0.6 * u + catSize * 1.3
  }
  headBottom = Math.max(headBottom, pad + logoSize) + 3.5 * u
  ops.push({ kind: 'rect', x: pad, y: headBottom, w: 16 * u, h: 1 * u, radius: 0.5 * u, fill: colors.accent })

  // Phone, WhatsApp, address: label in the main colour, value in ink. The block sits just above the bottom strip
  // (a card's details read from the bottom up) and never runs into the name or past the strip.
  const size = 5.2 * u
  const lh = 1.3
  const gap = 1.4 * u
  const top = headBottom + 4 * u
  const limit = H - bandH - stripH - 4 * u
  const rows = input.lines.map((line) => {
    const label = `${line.label}:`
    const valueX = pad + measure(label, size, 700) + 1.5 * u
    const lines = clampLines(wrapText(line.value, right - valueX, size, 500, measure), line.maxLines ?? 1, right - valueX, size, 500, measure)
    return { label, valueX, lines }
  })
  // Drop rows from the end until the block fits (the address is last).
  const blockHeight = (list: typeof rows) => list.reduce((sum, r) => sum + r.lines.length * size * lh, 0) + Math.max(0, list.length - 1) * gap
  while (rows.length > 0 && blockHeight(rows) > limit - top) {
    const last = rows[rows.length - 1]
    if (last.lines.length > 1) last.lines = clampLines(last.lines, last.lines.length - 1, right - last.valueX, size, 500, measure)
    else rows.pop()
  }
  let y = Math.max(top, limit - blockHeight(rows))
  for (const row of rows) {
    ops.push({ kind: 'text', lines: [row.label], x: pad, y, size, lineHeight: lh, weight: 700, color: strong, align: 'left' })
    ops.push({ kind: 'text', lines: row.lines, x: row.valueX, y, size, lineHeight: lh, weight: 500, color: INK, align: 'left' })
    y += row.lines.length * size * lh + gap
  }
  return { width: W, height: H, ops }
}

/**
 * The counter "scan and pay" picture (competitor features stage 3): logo and shop name at the top, a big UPI QR on a
 * white card with the UPI ID written under it, "pay with any UPI app" and the shop's phone/place at the bottom. The QR
 * holds only the shop's own UPI ID (no amount). Works for the post, status and A4 print sizes.
 */
export function layoutUpiCard(input: {
  width: number
  height: number
  shopName: string
  /** e.g. "इथे स्कॅन करून पैसे द्या" */
  title: string
  upiId: string
  /** e.g. "कोणत्याही UPI app ने स्कॅन करा" */
  appsLine: string
  footerLine: string
  qr: QrMatrix
  colors: ReadyColors
  hasLogo: boolean
  measure: MeasureText
}): PosterLayoutResult {
  const { upiId, appsLine, ...rest } = input
  return layoutQrCard({ ...rest, codeLine: upiId, helpLine: appsLine })
}

/**
 * A counter QR picture (competitor features stages 3 and 4: UPI "scan and pay", "ऑफरसाठी जोडा"): logo and shop name
 * at the top, the title in a pill, a big QR on a white card with one bold line (the UPI ID, the WhatsApp number) and
 * one help line under it, and the shop's phone/place at the bottom. Works for the post, status and A4 print sizes.
 */
export function layoutQrCard(input: {
  width: number
  height: number
  shopName: string
  title: string
  /** Written in bold under the QR (what the QR points to). */
  codeLine: string
  /** Under it, in grey: how to use the QR. */
  helpLine: string
  footerLine: string
  qr: QrMatrix
  colors: ReadyColors
  hasLogo: boolean
  measure: MeasureText
}): PosterLayoutResult {
  const { width: W, height: H, colors, measure } = input
  const u = W / 100
  const pad = 7 * u
  const ops: PosterOp[] = []
  const bottom = mixColors(colors.primary, '#000000', 0.4)
  ops.push({ kind: 'rect', x: 0, y: 0, w: W, h: H, fill: { from: colors.primary, to: bottom } })
  ops.push({ kind: 'circle', cx: W * 0.95, cy: H * 0.04, r: W * 0.3, fill: colors.accent, alpha: 0.14 })
  const ink = textOn(colors.primary)
  const maxWidth = W - pad * 2

  // Top: logo, shop name, the title in a pill.
  let y = pad * 0.8
  if (input.hasLogo) {
    const logoSize = 15 * u
    ops.push({ kind: 'logo', x: (W - logoSize) / 2, y, w: logoSize, h: logoSize, radius: logoSize * 0.2, bg: WHITE })
    y += logoSize + 3 * u
  }
  const name = fitBlock(input.shopName, maxWidth, [8 * u, 7 * u, 6 * u], 800, 2, measure)
  ops.push({ kind: 'text', lines: name.lines, x: W / 2, y, size: name.size, lineHeight: 1.15, weight: 800, color: ink, align: 'center' })
  y += name.lines.length * name.size * 1.15 + 3 * u
  const titleSize = fitSize(input.title, maxWidth - 8 * u, 5 * u, 3.6 * u, 700, measure)
  const pillH = titleSize * 1.9
  const pillW = Math.min(maxWidth, measure(input.title, titleSize, 700) + 8 * u)
  ops.push({ kind: 'rect', x: (W - pillW) / 2, y, w: pillW, h: pillH, radius: pillH / 2, fill: colors.accent })
  ops.push({ kind: 'text', lines: [input.title], x: W / 2, y: y + (pillH - titleSize * 1.2) / 2, size: titleSize, lineHeight: 1.2, weight: 700, color: textOn(colors.accent), align: 'center' })
  y += pillH + 4 * u

  // Bottom: the shop's phone or place.
  const footSize = 3.6 * u
  const hasFoot = Boolean(input.footerLine.trim())
  const footTop = H - pad * 0.8 - (hasFoot ? footSize * 1.3 : 0)
  if (hasFoot) ops.push({ kind: 'text', lines: [oneLine(input.footerLine, maxWidth, footSize, 600, measure)], x: W / 2, y: footTop, size: footSize, lineHeight: 1.3, weight: 600, color: ink, align: 'center' })

  // The white card: QR, the bold line, the help line.
  const cardTop = y
  const cardBottom = footTop - 4 * u
  const inner = 6 * u
  const idSize = fitSize(input.codeLine, maxWidth - inner * 2, 5 * u, 3 * u, 700, measure)
  const apps = fitBlock(input.helpLine, maxWidth - inner * 2, [3.8 * u, 3.3 * u], 600, 2, measure)
  const textH = idSize * 1.3 + 1.5 * u + apps.lines.length * apps.size * 1.3
  const qrSize = Math.max(20 * u, Math.min(maxWidth - inner * 2, cardBottom - cardTop - inner * 2 - 3 * u - textH))
  const cardH = inner * 2 + qrSize + 3 * u + textH
  const top = cardTop + Math.max(0, (cardBottom - cardTop - cardH) / 2)
  ops.push({ kind: 'rect', x: pad, y: top, w: maxWidth, h: cardH, radius: 5 * u, fill: WHITE })
  ops.push(...qrOps(input.qr, (W - qrSize) / 2, top + inner, qrSize))
  let ty = top + inner + qrSize + 3 * u
  ops.push({ kind: 'text', lines: [input.codeLine], x: W / 2, y: ty, size: idSize, lineHeight: 1.3, weight: 700, color: INK, align: 'center' })
  ty += idSize * 1.3 + 1.5 * u
  ops.push({ kind: 'text', lines: apps.lines, x: W / 2, y: ty, size: apps.size, lineHeight: 1.3, weight: 600, color: MUTED, align: 'center' })
  return { width: W, height: H, ops }
}

/** A QR's share of the stand never goes below this many squares' worth, so a simple QR still prints at a good size. */
const STAND_MIN_WEIGHT = 57

/** The fewest lines first: one line at any of `sizes`, then two, and so on; cut only when nothing fits. */
function fitFew(text: string, maxWidth: number, sizes: number[], weight: number, maxLines: number, measure: MeasureText): { lines: string[]; size: number } {
  for (let count = 1; count <= maxLines; count++) {
    for (const size of sizes) {
      const lines = wrapText(text, maxWidth, size, weight, measure)
      if (lines.length <= count) return { lines, size }
    }
  }
  return fitBlock(text, maxWidth, sizes, weight, maxLines, measure)
}

/** A stand card's three lines of words at the largest scale whose height fits `room`. */
function fitStandText(block: StandLayoutBlock, width: number, room: number, u: number, measure: MeasureText) {
  let result = standText(block, width, 1, u, measure)
  for (const scale of [0.9, 0.8, 0.72, 0.65]) {
    if (result.titleH + result.space * 2 + result.codeH + result.helpH <= room) break
    result = standText(block, width, scale, u, measure)
  }
  return result
}

function standText(block: StandLayoutBlock, width: number, scale: number, u: number, measure: MeasureText) {
  const k = scale * u
  const title = fitFew(block.title, width, [5 * k, 4.4 * k, 3.8 * k], 800, 2, measure)
  // The UPI ID or number stays on one line where it can (smaller first, then two lines).
  const code = fitFew(block.codeLine, width, [4 * k, 3.5 * k, 3 * k, 2.6 * k], 700, 2, measure)
  const help = fitBlock(block.helpLine, width, [3.4 * k, 3 * k], 500, 3, measure)
  return {
    title,
    code,
    help,
    titleH: title.lines.length * title.size * 1.2,
    codeH: code.lines.length * code.size * 1.25,
    helpH: help.lines.length * help.size * 1.3,
    space: 1.5 * k,
  }
}

export interface StandLayoutBlock {
  title: string
  codeLine: string
  helpLine: string
  qr: QrMatrix
}

/**
 * "QR स्टँड" (competitor features stage 24): the shop's QR codes together on one A4 sheet for the counter. Logo and
 * shop name at the top with a "scan here" pill; one white card per QR (the QR on the left, what it is for, the UPI
 * ID / number / review line and how to use it on the right); the shop's phone or place at the bottom. One QR alone
 * is drawn as the usual big counter QR (`layoutQrCard()`). Every word comes from the shop's saved details or approved
 * words.
 */
export function layoutQrStand(input: {
  width: number
  height: number
  shopName: string
  heading: string
  blocks: StandLayoutBlock[]
  footerLine: string
  colors: ReadyColors
  hasLogo: boolean
  measure: MeasureText
}): PosterLayoutResult {
  const { width: W, height: H, colors, measure, blocks } = input
  if (blocks.length === 1) {
    const [only] = blocks
    return layoutQrCard({ ...input, title: only.title, codeLine: only.codeLine, helpLine: only.helpLine, qr: only.qr })
  }
  const u = W / 100
  const pad = 6 * u
  const ops: PosterOp[] = []
  const bottom = mixColors(colors.primary, '#000000', 0.4)
  ops.push({ kind: 'rect', x: 0, y: 0, w: W, h: H, fill: { from: colors.primary, to: bottom } })
  ops.push({ kind: 'circle', cx: W * 0.95, cy: H * 0.03, r: W * 0.3, fill: colors.accent, alpha: 0.14 })
  const ink = textOn(colors.primary)
  const maxWidth = W - pad * 2

  // Top: logo, shop name, the "scan here" pill.
  let y = pad * 0.8
  if (input.hasLogo) {
    const logoSize = 12 * u
    ops.push({ kind: 'logo', x: (W - logoSize) / 2, y, w: logoSize, h: logoSize, radius: logoSize * 0.2, bg: WHITE })
    y += logoSize + 2.5 * u
  }
  const name = fitBlock(input.shopName, maxWidth, [7.5 * u, 6.5 * u, 5.6 * u], 800, 2, measure)
  ops.push({ kind: 'text', lines: name.lines, x: W / 2, y, size: name.size, lineHeight: 1.15, weight: 800, color: ink, align: 'center' })
  y += name.lines.length * name.size * 1.15 + 2.5 * u
  const headSize = fitSize(input.heading, maxWidth - 8 * u, 4.6 * u, 3.4 * u, 700, measure)
  const pillH = headSize * 1.9
  const pillW = Math.min(maxWidth, measure(input.heading, headSize, 700) + 8 * u)
  ops.push({ kind: 'rect', x: (W - pillW) / 2, y, w: pillW, h: pillH, radius: pillH / 2, fill: colors.accent })
  ops.push({ kind: 'text', lines: [input.heading], x: W / 2, y: y + (pillH - headSize * 1.2) / 2, size: headSize, lineHeight: 1.2, weight: 700, color: textOn(colors.accent), align: 'center' })
  y += pillH + 3.5 * u

  // Bottom: the shop's phone or place.
  const footSize = 3.4 * u
  const hasFoot = Boolean(input.footerLine.trim())
  const footTop = H - pad * 0.8 - (hasFoot ? footSize * 1.3 : 0)
  if (hasFoot) ops.push({ kind: 'text', lines: [oneLine(input.footerLine, maxWidth, footSize, 600, measure)], x: W / 2, y: footTop, size: footSize, lineHeight: 1.3, weight: 600, color: ink, align: 'center' })

  // One white card per QR, sharing the space between the top and the bottom. A denser QR (the WhatsApp join link with
  // its message has about three times the squares of a UPI ID) gets a taller card, so every square prints large
  // enough to scan; the QR codes sit centred in one column so the words line up.
  const gap = 3 * u
  const area = footTop - 3 * u - y - gap * (blocks.length - 1)
  const weights = blocks.map((block) => Math.max(block.qr.size, STAND_MIN_WEIGHT))
  const total = weights.reduce((sum, w) => sum + w, 0)
  const cards = blocks.map((block, index) => {
    const cardH = (area * weights[index]) / total
    const inner = Math.min(4.5 * u, cardH * 0.1)
    return { block, cardH, inner, qrSize: Math.min(cardH - inner * 2, maxWidth * 0.4) }
  })
  const column = Math.max(...cards.map((card) => card.qrSize))
  const side = Math.min(...cards.map((card) => card.inner))
  const textX = pad + side + column + side * 1.4
  const textW = W - pad - side - textX
  const strong = strongOnPaper(colors.primary)
  let top = y
  for (const { block, cardH, inner, qrSize } of cards) {
    ops.push({ kind: 'rect', x: pad, y: top, w: maxWidth, h: cardH, radius: 4 * u, fill: WHITE })
    ops.push({ kind: 'rect', x: pad, y: top + cardH * 0.2, w: 1.2 * u, h: cardH * 0.6, radius: 0.6 * u, fill: colors.accent })
    ops.push(...qrOps(block.qr, pad + side + (column - qrSize) / 2, top + (cardH - qrSize) / 2, qrSize))

    // The words shrink together until they fit inside the card (a short card on a three-QR sheet).
    const { title, code, help, titleH, codeH, helpH, space } = fitStandText(block, textW, cardH - inner * 2, u, measure)
    const textH = titleH + space + codeH + space + helpH
    let ty = top + Math.max(inner, (cardH - textH) / 2)
    ops.push({ kind: 'text', lines: title.lines, x: textX, y: ty, size: title.size, lineHeight: 1.2, weight: 800, color: strong, align: 'left' })
    ty += titleH + space
    ops.push({ kind: 'text', lines: code.lines, x: textX, y: ty, size: code.size, lineHeight: 1.25, weight: 700, color: INK, align: 'left' })
    ty += codeH + space
    ops.push({ kind: 'text', lines: help.lines, x: textX, y: ty, size: help.size, lineHeight: 1.3, weight: 500, color: MUTED, align: 'left' })
    top += cardH + gap
  }
  return { width: W, height: H, ops }
}

// ---------------------------------------------------------------------------------------------------------------
// Festival posters (competitor features stage 25)

/** The light design's paper, top then bottom. */
export const LIGHT_PAPER = ['#fffaf0', '#ffefd5'] as const

export interface FestivalPosterColors {
  bg: readonly [string, string]
  title: string
  ink: string
  band: string
  /** Light design only: the outer and inner frame lines. */
  frame: readonly [string, string] | null
}

/** The colours of one design: the festival's own, the light paper with the festival's strongest colour, or the shop's. */
export function festivalPosterColors(design: PosterDesign, art: PosterArt, brand: ReadyColors): FestivalPosterColors {
  const { palette } = art
  if (design === 'festive') return { bg: palette.bg, title: palette.title, ink: palette.ink, band: palette.band, frame: null }
  if (design === 'light') {
    const contrast = (c: string) => Math.min(contrastRatio(c, LIGHT_PAPER[0]), contrastRatio(c, LIGHT_PAPER[1]))
    const strong = [palette.bg[0], palette.bg[1], palette.band].reduce((best, c) => (contrast(c) > contrast(best) ? c : best))
    const title = contrast(strong) >= 3 ? strong : INK
    return { bg: LIGHT_PAPER, title, ink: INK, band: contrast(strong) >= 3 ? strong : INK, frame: [title, palette.band] }
  }
  const bottom = mixColors(brand.primary, '#000000', 0.4)
  const ink = textOn(brand.primary)
  const title = contrastRatio(brand.accent, brand.primary) >= 3 && contrastRatio(brand.accent, bottom) >= 3 ? brand.accent : ink
  return { bg: [brand.primary, bottom], title, ink, band: brand.accent, frame: null }
}

/**
 * A festival poster: the festival's top decoration and drawing, the approved greeting and line, and the footer with
 * the shop's name, phone/place and logo. Three designs share the same drawing (`festivalPosterColors`).
 */
export function layoutFestivalPoster(input: {
  width: number
  height: number
  design: PosterDesign
  art: PosterArt
  title: string
  line: string
  brand: ReadyColors
  shopName: string
  footerLine: string
  hasLogo: boolean
  measure: MeasureText
}): PosterLayoutResult {
  const { width: W, height: H, design, art, measure } = input
  const u = W / 100
  const colors = festivalPosterColors(design, art, input.brand)
  const ops: PosterOp[] = [{ kind: 'rect', x: 0, y: 0, w: W, h: H, fill: { from: colors.bg[0], to: colors.bg[1] } }]
  if (!colors.frame) {
    ops.push({ kind: 'circle', cx: W * 0.92, cy: H * 0.12, r: W * 0.4, fill: colors.band, alpha: 0.12 })
    ops.push({ kind: 'circle', cx: W * 0.06, cy: H * 0.8, r: W * 0.28, fill: colors.band, alpha: 0.1 })
  }
  const footerTop = footerBand(ops, { W, H, u, fill: colors.band, shopName: input.shopName, footerLine: input.footerLine, hasLogo: input.hasLogo, measure })
  if (colors.frame) {
    ops.push({ kind: 'rect', x: 3 * u, y: 3 * u, w: W - 6 * u, h: footerTop - 6 * u, radius: 3 * u, stroke: colors.frame[0], lineWidth: 1.2 * u })
    ops.push({ kind: 'rect', x: 5 * u, y: 5 * u, w: W - 10 * u, h: footerTop - 10 * u, radius: 2 * u, stroke: colors.frame[1], lineWidth: 0.5 * u })
  }
  const artInk = colors.frame ? INK : colors.ink
  const decor = design === 'brand' ? { ops: [], height: 0 } : decorOps(art.decor, W, u, { ink: artInk, bg: colors.bg[0] })
  ops.push(...decor.ops)

  const side = colors.frame ? 9 * u : 7 * u
  const maxWidth = W - side * 2
  const top = Math.max(decor.height + 3 * u, colors.frame ? 8 * u : 6 * u)
  const bottom = footerTop - 5 * u
  const area = bottom - top
  const title = fitBlock(input.title, maxWidth, [9 * u, 7.8 * u, 6.6 * u], 800, 3, measure)
  const line = fitBlock(input.line, maxWidth, [5 * u, 4.4 * u, 3.8 * u], 600, 4, measure)
  const titleH = title.lines.length * title.size * 1.2
  const lineH = line.lines.length * line.size * 1.4
  const dividerH = 0.9 * u
  const textH = titleH + 3 * u + dividerH + 3 * u + lineH
  const gap = 4 * u
  const artS = Math.min(W * 0.62, area - textH - gap)
  const drawArt = artS >= W * 0.2
  const blockH = (drawArt ? artS + gap : 0) + textH
  let y = top + Math.max(0, (area - blockH) / 2)
  if (drawArt) {
    const cy = y + artS / 2
    ops.push(...motifOps(art.motif, { cx: W / 2, cy, s: artS }, { ink: artInk, bg: mixColors(colors.bg[0], colors.bg[1], Math.min(1, Math.max(0, cy / H))) }))
    y += artS + gap
  }
  ops.push({ kind: 'text', lines: title.lines, x: W / 2, y, size: title.size, lineHeight: 1.2, weight: 800, color: colors.title, align: 'center' })
  y += titleH + 3 * u
  ops.push({ kind: 'rect', x: W / 2 - 9 * u, y, w: 18 * u, h: dividerH, radius: dividerH / 2, fill: colors.frame ? colors.frame[1] : colors.band })
  y += dividerH + 3 * u
  ops.push({ kind: 'text', lines: line.lines, x: W / 2, y, size: line.size, lineHeight: 1.4, weight: 600, color: colors.ink, align: 'center' })
  return { width: W, height: H, ops }
}
