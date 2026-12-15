import type { PosterDecor, PosterMotif } from '@/lib/config/festival-posters'
import type { PosterOp } from '@/lib/media/poster-layout'

/*
 * The festival drawings of "सणांचे पोस्टर" (competitor features stage 25). Pure: each motif is drawn once, in code, from
 * simple shapes (lamps, kites, flags, flowers, leaves, coins…) inside a square box, so every shop gets the same design
 * and only the shop's name, phone and logo change. No pictures are downloaded, no AI, no deities or people.
 *
 * Coordinates inside a motif are relative to its box: (0, 0) is the middle and the box runs from -0.5 to 0.5 each way.
 */

export type Pt = [number, number]
/** A square box: middle (cx, cy) and side s, in picture pixels. */
export interface ArtBox {
  cx: number
  cy: number
  s: number
}
/** `ink`: a colour that reads on the background (strings, thin lines); `bg`: the background behind the motif. */
export interface ArtContext {
  ink: string
  bg: string
}

const TAU = Math.PI * 2
const WHITE = '#ffffff'
const GOLD = '#ffd166'
const MARIGOLD = ['#ff7b00', '#ffa200', '#ffba08'] as const

// ---------------------------------------------------------------------------------------------------------------
// Shapes (relative coordinates)

/** Points of an ellipse arc from angle a0 to a1 (both included). */
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)])
  }
  return pts
}

const ellipse = (cx: number, cy: number, rx: number, ry: number, n = 36): Pt[] => arc(cx, cy, rx, ry, 0, TAU, n).slice(0, -1)

function rotate(pts: Pt[], cx: number, cy: number, angle: number): Pt[] {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c])
}

/** A quadratic curve from p0 to p1 bent towards c. */
function curve(p0: Pt, c: Pt, p1: Pt, n = 12): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const m = 1 - t
    pts.push([m * m * p0[0] + 2 * m * t * c[0] + t * t * p1[0], m * m * p0[1] + 2 * m * t * c[1] + t * t * p1[1]])
  }
  return pts
}

/** The outline of a line through `pts`, `width` wide (strings, rays, sticks). */
function stroke(pts: Pt[], width: number): Pt[] {
  const half = width / 2
  const left: Pt[] = []
  const right: Pt[] = []
  pts.forEach(([x, y], i) => {
    const prev = pts[Math.max(0, i - 1)]
    const next = pts[Math.min(pts.length - 1, i + 1)]
    const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1
    const nx = -(next[1] - prev[1]) / len
    const ny = (next[0] - prev[0]) / len
    left.push([x + nx * half, y + ny * half])
    right.push([x - nx * half, y - ny * half])
  })
  return [...left, ...right.reverse()]
}

function star(cx: number, cy: number, rOut: number, rIn: number, n: number, turn = -Math.PI / 2): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? rOut : rIn
    const a = turn + (i * Math.PI) / n
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
  }
  return pts
}

/** A ring: the outer circle one way and the inner circle back, so the middle stays empty (non-zero fill rule). */
function ring(cx: number, cy: number, r: number, width: number, n = 48): Pt[] {
  return [...arc(cx, cy, r, r, 0, TAU, n), ...arc(cx, cy, r - width, r - width, TAU, 0, n)]
}

/** A pointed leaf or petal from its base (bx, by), `len` long and `width` wide, pointing along `angle` (-π/2 = up). */
function leaf(bx: number, by: number, len: number, width: number, angle: number, n = 10): Pt[] {
  const one = curve([0, 0], [len / 2, -width], [len, 0], n)
  const two = curve([len, 0], [len / 2, width], [0, 0], n)
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [...one, ...two.slice(1, -1)].map(([x, y]) => [bx + x * c - y * s, by + x * s + y * c])
}

/** A heart with its point at (px, py), `w` wide, the lobes towards `angle` (-π/2 = up). */
function heart(px: number, py: number, w: number, angle = -Math.PI / 2, n = 48): Pt[] {
  const k = w / 32
  const pts: Pt[] = []
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU
    const x = 16 * Math.sin(t) ** 3
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    pts.push([x * k, (y - 17) * k])
  }
  return rotate(pts, 0, 0, angle + Math.PI / 2).map(([x, y]) => [px + x, py + y])
}

// ---------------------------------------------------------------------------------------------------------------
// Drawing in a box

interface Pen {
  poly: (pts: Pt[], fill: string, alpha?: number) => void
  dot: (x: number, y: number, r: number, fill: string, alpha?: number) => void
  line: (pts: Pt[], width: number, fill: string, alpha?: number) => void
  box: (x: number, y: number, k: number) => ArtBox
  ops: PosterOp[]
}

function pen(b: ArtBox, ops: PosterOp[] = []): Pen {
  const map = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [b.cx + x * b.s, b.cy + y * b.s])
  const poly = (pts: Pt[], fill: string, alpha?: number) => {
    ops.push(alpha === undefined ? { kind: 'polygon', points: map(pts), fill } : { kind: 'polygon', points: map(pts), fill, alpha })
  }
  return {
    ops,
    poly,
    dot: (x, y, r, fill, alpha) => {
      const op: PosterOp = { kind: 'circle', cx: b.cx + x * b.s, cy: b.cy + y * b.s, r: r * b.s, fill }
      ops.push(alpha === undefined ? op : { ...op, alpha })
    },
    line: (pts, width, fill, alpha) => poly(stroke(pts, width), fill, alpha),
    box: (x, y, k) => ({ cx: b.cx + x * b.s, cy: b.cy + y * b.s, s: b.s * k }),
  }
}

const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]

function sparkle(p: Pen, x: number, y: number, r: number, fill = GOLD) {
  p.poly(star(x, y, r, r * 0.28, 4), fill)
}

function marigold(p: Pen, x: number, y: number, r: number, index = 0) {
  p.dot(x, y, r, MARIGOLD[index % 3])
  p.dot(x, y, r * 0.62, MARIGOLD[(index + 1) % 3])
  p.dot(x, y, r * 0.28, '#e85d04')
}

function flower(p: Pen, x: number, y: number, r: number, petal: string, middle: string, petals = 8) {
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU
    p.dot(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.42, petal)
  }
  p.dot(x, y, r * 0.38, middle)
}

// ---------------------------------------------------------------------------------------------------------------
// Motifs

function diya(p: Pen) {
  p.dot(0, -0.14, 0.3, GOLD, 0.18)
  p.dot(0, -0.14, 0.19, GOLD, 0.28)
  p.poly(ellipse(0, 0.3, 0.13, 0.04), '#8c3412')
  p.poly([[-0.34, 0.04], [0.22, 0.04], [0.43, -0.04], [0.33, 0.08], ...arc(0, 0.04, 0.34, 0.24, 0.35, Math.PI, 18)], '#b5481d')
  p.poly(ellipse(0, 0.045, 0.3, 0.04), '#5a1e0a')
  for (const x of [-0.2, -0.1, 0, 0.1, 0.2]) p.dot(x, 0.17, 0.02, GOLD)
  const flame = (w: number, h: number, by: number): Pt[] => [
    ...arc(0, by, w, w * 0.9, 0, Math.PI, 12),
    ...curve([-w, by], [-w * 1.05, by - h * 0.55], [0, by - h], 10).slice(1),
    ...curve([0, by - h], [w * 1.05, by - h * 0.55], [w, by], 10).slice(1, -1),
  ]
  p.poly(flame(0.075, 0.3, 0), '#ff9f1c')
  p.poly(flame(0.04, 0.17, -0.005), '#fff3b0')
}

function diwali(p: Pen) {
  for (const [x, y, r] of [
    [-0.4, -0.32, 0.05],
    [0.4, -0.36, 0.04],
    [0.42, 0.0, 0.03],
    [-0.42, 0.02, 0.03],
  ]) {
    sparkle(p, x, y, r)
  }
  diya(pen(p.box(0, -0.06, 0.78), p.ops))
  diya(pen(p.box(-0.32, 0.33, 0.36), p.ops))
  diya(pen(p.box(0.32, 0.33, 0.36), p.ops))
}

function kiteAt(p: Pen, x: number, y: number, k: number, a: string, b: string, tail: string) {
  const at = ([px, py]: Pt): Pt => [x + px * k, y + py * k]
  const top = at([0, -0.42])
  const right = at([0.3, -0.1])
  const bottom = at([0, 0.3])
  const left = at([-0.3, -0.1])
  const mid = at([0, -0.1])
  p.poly([top, left, mid], a)
  p.poly([top, right, mid], b)
  p.poly([bottom, left, mid], b)
  p.poly([bottom, right, mid], a)
  p.line([top, bottom], 0.012 * k, '#5c3d2e')
  p.line(curve(left, at([0, -0.18]), right), 0.01 * k, '#5c3d2e')
  p.poly([bottom, at([-0.07, 0.26]), at([-0.07, 0.35])], tail)
  p.poly([bottom, at([0.07, 0.26]), at([0.07, 0.35])], tail)
}

function kite(p: Pen, ctx: ArtContext) {
  p.line(curve([-0.08, 0.285], [0.1, 0.5], [0.46, 0.3]), 0.008, ctx.ink, 0.8)
  p.line(curve([0.32, -0.178], [0.44, -0.05], [0.46, 0.08]), 0.006, ctx.ink, 0.7)
  kiteAt(p, -0.08, 0, 0.95, '#e63946', '#ffd166', '#2a9d8f')
  kiteAt(p, 0.32, -0.28, 0.34, '#3a86ff', '#ffffff', '#ff006e')
}

function tricolour(p: Pen) {
  const x0 = -0.35
  const x1 = 0.42
  const top = -0.36
  const band = 0.15
  const wave = (x: number) => 0.03 * Math.sin(((x - x0) / (x1 - x0)) * TAU)
  const xs = Array.from({ length: 25 }, (_, i) => x0 + ((x1 - x0) * i) / 24)
  const edge = (k: number): Pt[] => xs.map((x) => [x, top + k * band + wave(x)])
  p.poly(rect(-0.38, -0.44, -0.35, 0.46), '#8d6e63')
  p.dot(-0.365, -0.45, 0.025, '#c9a227')
  const flag = [...edge(0), ...edge(3).reverse()]
  p.poly(flag.map(([x, y]) => [x + 0.015, y + 0.02]), '#000000', 0.12)
  const colours = ['#ff9933', '#ffffff', '#138808']
  colours.forEach((fill, k) => p.poly([...edge(k), ...edge(k + 1).reverse()], fill))
  const cx = (x0 + x1) / 2
  const cy = top + band * 1.5 + wave(cx)
  const navy = '#000080'
  p.poly(ring(cx, cy, 0.06, 0.011), navy)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU
    p.line([[cx + Math.cos(a) * 0.012, cy + Math.sin(a) * 0.012], [cx + Math.cos(a) * 0.052, cy + Math.sin(a) * 0.052]], 0.004, navy)
  }
  p.dot(cx, cy, 0.013, navy)
}

function gudi(p: Pen) {
  p.poly(rect(-0.014, -0.22, 0.014, 0.47), '#a1887f')
  const wave: Pt[] = [
    [0.22, 0.14],
    [0.15, 0.19],
    [0.08, 0.15],
    [0, 0.2],
    [-0.08, 0.15],
    [-0.15, 0.19],
    [-0.22, 0.14],
  ]
  p.poly([[-0.07, -0.21], [0.07, -0.21], ...wave], '#ffd60a')
  for (const [top, bottom] of [
    [-0.035, -0.11],
    [0, 0],
    [0.035, 0.11],
  ]) {
    p.line([[top, -0.2], [bottom, 0.15]], 0.008, '#e9b500')
  }
  p.poly([...wave, ...[...wave].reverse().map(([x, y]): Pt => [x * 0.92, y - 0.05])], '#2a9d8f')
  for (const [angle, fill] of [
    [Math.PI - 0.5, '#2d6a4f'],
    [Math.PI + 0.3, '#40916c'],
    [0.5, '#2d6a4f'],
    [-0.3, '#40916c'],
  ] as const) {
    const bx = Math.cos(angle) < 0 ? -0.06 : 0.06
    p.poly(leaf(bx, -0.225, 0.14, 0.045, angle), fill)
  }
  p.poly(rect(-0.065, -0.245, 0.065, -0.205), '#8d4b20')
  p.dot(0, -0.33, 0.1, '#c47a3d')
  p.dot(-0.035, -0.36, 0.03, '#eaa76b', 0.8)
  p.dot(0, -0.43, 0.018, '#8d4b20')
  for (let i = 0; i < 7; i++) p.dot(-0.075 + i * 0.025, -0.2, 0.018, MARIGOLD[i % 2 === 0 ? 0 : 2])
  for (const [x, y] of curve([0.07, -0.19], [0.22, -0.1], [0.13, 0.03], 6)) p.dot(x, y, 0.017, '#fde2e4')
}

function rakhi(p: Pen) {
  const thread: Pt[] = Array.from({ length: 41 }, (_, i) => {
    const x = -0.45 + (0.9 * i) / 40
    return [x, 0.015 * Math.sin(x * 20)]
  })
  p.line(thread, 0.022, '#d00000')
  p.line(thread, 0.007, GOLD)
  p.dot(-0.45, 0, 0.025, GOLD)
  p.dot(0.45, 0, 0.025, GOLD)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    p.dot(Math.cos(a) * 0.265, Math.sin(a) * 0.265, 0.013, '#fff1c1')
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    p.dot(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.075, '#ff006e')
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2
    p.dot(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.06, '#ffbe0b')
  }
  p.dot(0, 0, 0.085, '#fb5607')
  p.dot(0, 0, 0.045, WHITE)
  p.dot(0, 0, 0.028, '#3a86ff')
}

function holi(p: Pen) {
  const splashes: [number, number, number, string][] = [
    [-0.22, -0.2, 0.13, '#ff006e'],
    [0.2, -0.22, 0.11, '#ffbe0b'],
    [-0.25, 0.22, 0.1, '#3a86ff'],
    [0.24, 0.2, 0.12, '#fb5607'],
    [0, 0.03, 0.14, '#38b000'],
  ]
  splashes.forEach(([x, y, r, fill], n) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + n + 0.3
      p.dot(x + Math.cos(a) * r * 1.55, y + Math.sin(a) * r * 1.55, r * 0.1, fill, 0.95)
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + n
      p.dot(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, r * 0.32, fill, 0.95)
    }
    p.dot(x, y, r, fill, 0.95)
  })
}

/** A crescent moon: outer circle (x, y, R), the part not covered by a circle of radius r moved d to the right. */
function crescent(x: number, y: number, R: number, r: number, d: number, tilt: number): Pt[] {
  const ix = (R * R - r * r + d * d) / (2 * d)
  const iy = Math.sqrt(Math.max(0, R * R - ix * ix))
  const alpha = Math.atan2(iy, ix)
  const beta = Math.atan2(iy, ix - d)
  const outer = arc(0, 0, R, R, alpha, TAU - alpha, 30)
  const inner = arc(d, 0, r, r, TAU - beta, beta, 30)
  return rotate([...outer, ...inner].map(([px, py]): Pt => [px + x, py + y]), x, y, tilt)
}

function moon(p: Pen) {
  p.poly(crescent(-0.04, -0.02, 0.3, 0.26, 0.13, -0.45), '#f9d56e')
  p.poly(star(0.24, -0.2, 0.075, 0.032, 5), '#f9d56e')
  sparkle(p, 0.32, 0.14, 0.035, '#f9d56e')
  sparkle(p, -0.38, -0.32, 0.03, '#f9d56e')
  sparkle(p, 0.06, 0.38, 0.03, '#f9d56e')
}

function xmasTree(p: Pen) {
  p.poly(rect(-0.04, 0.3, 0.04, 0.42), '#6d4c41')
  p.poly([[0, -0.03], [-0.34, 0.3], [0.34, 0.3]], '#348a60')
  p.poly([[0, -0.17], [-0.27, 0.12], [0.27, 0.12]], '#2f7d57')
  p.poly([[0, -0.3], [-0.2, -0.05], [0.2, -0.05]], '#2d6a4f')
  for (const [x, y, fill] of [
    [-0.08, 0.0, '#e63946'],
    [0.1, -0.08, GOLD],
    [-0.15, 0.2, GOLD],
    [0.14, 0.15, '#e63946'],
    [0.0, 0.22, '#4cc9f0'],
    [-0.02, -0.15, '#e63946'],
  ] as const) {
    p.dot(x, y, 0.028, fill)
  }
  p.poly(star(0, -0.33, 0.08, 0.035, 5), GOLD)
  p.poly(rect(0.16, 0.32, 0.3, 0.44), '#e63946')
  p.poly(rect(0.215, 0.32, 0.245, 0.44), GOLD)
  p.poly(rect(-0.32, 0.34, -0.18, 0.44), '#4361ee')
  p.poly(rect(-0.32, 0.375, -0.18, 0.4), GOLD)
  sparkle(p, -0.36, -0.3, 0.04)
  sparkle(p, 0.36, -0.22, 0.035)
}

function fireworks(p: Pen) {
  const bursts: [number, number, number, string][] = [
    [-0.2, -0.15, 0.2, '#ffd60a'],
    [0.22, -0.22, 0.16, '#ff4d6d'],
    [0.12, 0.18, 0.18, '#4cc9f0'],
    [-0.25, 0.25, 0.12, '#80ffdb'],
  ]
  for (const [x, y, r, fill] of bursts) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU
      p.line([[x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35], [x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88]], 0.012, fill)
      p.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.012, fill)
    }
    p.dot(x, y, r * 0.12, fill, 0.9)
  }
  sparkle(p, 0.38, 0.0, 0.035)
  sparkle(p, -0.02, -0.4, 0.03)
}

function modakShape(x: number, by: number, w: number, h: number): Pt[] {
  return [
    ...arc(x, by, w, w * 0.35, 0, Math.PI, 12),
    ...curve([x - w, by], [x - w * 0.95, by - h * 0.55], [x, by - h], 10).slice(1),
    ...curve([x, by - h], [x + w * 0.95, by - h * 0.55], [x + w, by], 10).slice(1, -1),
  ]
}

function modak(p: Pen) {
  p.poly(ellipse(0, 0.24, 0.4, 0.12), '#d4a373')
  p.poly(ellipse(0, 0.22, 0.34, 0.09), '#e9c46a')
  const one = (x: number, by: number, w: number, h: number) => {
    p.poly(modakShape(x, by, w, h), '#fff4dc')
    for (const k of [-0.5, 0, 0.5]) p.line(curve([x, by - h], [x + k * w * 1.1, by - h * 0.45], [x + k * w * 0.9, by + w * 0.2]), 0.006, '#e6c79c')
  }
  one(-0.17, 0.2, 0.11, 0.3)
  one(0.17, 0.2, 0.11, 0.3)
  one(0, 0.15, 0.13, 0.36)
  marigold(p, -0.35, -0.25, 0.08, 0)
  marigold(p, 0.35, -0.25, 0.08, 1)
  marigold(p, 0, -0.38, 0.06, 2)
}

function dandiya(p: Pen) {
  const colours = ['#ff006e', '#ffbe0b', '#3a86ff', '#38b000']
  for (const theta of [-0.6, 0.6]) {
    const d: Pt = [Math.sin(theta), -Math.cos(theta)]
    for (let i = 0; i < 8; i++) {
      const t0 = -0.4 + i * 0.1
      const t1 = t0 + 0.1
      p.line([[d[0] * t0, d[1] * t0], [d[0] * t1, d[1] * t1]], 0.05, colours[(i + (theta > 0 ? 1 : 0)) % 4])
    }
    const end: Pt = d[1] > 0 ? [d[0] * 0.4, d[1] * 0.4] : [-d[0] * 0.4, -d[1] * 0.4]
    for (const k of [-0.025, 0, 0.025]) p.line([end, [end[0] + k, end[1] + 0.06]], 0.008, GOLD)
    p.dot(end[0], end[1], 0.035, GOLD)
  }
  for (const [x, y] of [
    [-0.4, -0.2],
    [0.4, -0.2],
    [0, -0.42],
  ]) {
    p.dot(x, y, 0.02, WHITE, 0.9)
  }
  flower(p, -0.38, 0.24, 0.06, '#ff70a6', GOLD)
  flower(p, 0.38, 0.24, 0.06, '#ffd166', '#e85d04')
}

function aapta(p: Pen) {
  const S: Pt = [0, 0.22]
  p.line([S, [0, 0.44]], 0.016, '#386641')
  for (const [turn, fill] of [
    [-0.65, '#5f9a3a'],
    [0.65, '#5f9a3a'],
    [0, '#70a845'],
  ] as const) {
    const angle = -Math.PI / 2 + turn
    p.poly(heart(S[0], S[1], 0.4, angle), fill)
    p.line([S, [S[0] + Math.cos(angle) * 0.3, S[1] + Math.sin(angle) * 0.3]], 0.008, '#386641')
  }
  marigold(p, -0.3, -0.3, 0.07, 0)
  marigold(p, 0, -0.36, 0.07, 1)
  marigold(p, 0.3, -0.3, 0.07, 2)
}

function belpatra(p: Pen) {
  const S: Pt = [0, 0.26]
  p.line([S, [0, 0.44]], 0.016, '#2d6a4f')
  for (const [turn, len, width] of [
    [-0.95, 0.4, 0.17],
    [0.95, 0.4, 0.17],
    [0, 0.5, 0.19],
  ]) {
    const angle = -Math.PI / 2 + turn
    p.poly(leaf(S[0], S[1], len, width, angle), '#40916c')
    p.line([S, [S[0] + Math.cos(angle) * len * 0.9, S[1] + Math.sin(angle) * len * 0.9]], 0.007, '#1b4332')
  }
  p.poly(crescent(0.33, -0.33, 0.09, 0.078, 0.04, -0.45), '#f4d35e')
  sparkle(p, -0.35, -0.32, 0.035, '#f4d35e')
  sparkle(p, 0.38, 0.05, 0.03, '#f4d35e')
}

function sunAt(p: Pen, x: number, y: number, k: number) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    const reach = (i % 2 === 0 ? 0.4 : 0.33) * k
    const half = TAU / 64
    p.poly(
      [
        [x + Math.cos(a - half) * 0.2 * k, y + Math.sin(a - half) * 0.2 * k],
        [x + Math.cos(a) * reach, y + Math.sin(a) * reach],
        [x + Math.cos(a + half) * 0.2 * k, y + Math.sin(a + half) * 0.2 * k],
      ],
      '#ffb703',
    )
  }
  p.dot(x, y, 0.2 * k, GOLD)
  p.dot(x, y, 0.15 * k, '#ffe8a3')
}

function sun(p: Pen) {
  sunAt(p, 0, -0.02, 1.05)
}

function sunrise(p: Pen) {
  sunAt(p, 0, 0.05, 0.9)
  p.poly([[-0.48, 0.46], [-0.48, 0.2], [-0.3, 0.05], [-0.12, 0.16], [0.05, 0.02], [0.25, 0.14], [0.48, 0.04], [0.48, 0.46]], '#588157')
  p.poly([[-0.48, 0.46], [-0.48, 0.3], [-0.25, 0.2], [0, 0.3], [0.2, 0.22], [0.48, 0.32], [0.48, 0.46]], '#3a5a40')
}

function fort(p: Pen) {
  sunAt(p, -0.26, -0.24, 0.55)
  p.poly([[-0.48, 0.46], [-0.48, 0.26], [-0.3, 0.12], [-0.18, 0], [0.18, 0], [0.3, 0.12], [0.48, 0.24], [0.48, 0.46]], '#6b705c')
  p.poly([[-0.48, 0.46], [-0.48, 0.34], [-0.2, 0.26], [0.05, 0.36], [0.3, 0.28], [0.48, 0.36], [0.48, 0.46]], '#3a5a40')
  const stone = '#8d6e63'
  p.poly(rect(-0.17, -0.08, 0.17, 0.001), stone)
  for (let x = -0.15; x < 0.12; x += 0.06) p.poly(rect(x, -0.11, x + 0.03, -0.079), stone)
  for (const x0 of [-0.2, 0.12]) {
    p.poly(rect(x0, -0.14, x0 + 0.08, 0.001), '#795548')
    p.poly(rect(x0, -0.165, x0 + 0.025, -0.139), '#795548')
    p.poly(rect(x0 + 0.055, -0.165, x0 + 0.08, -0.139), '#795548')
  }
  p.poly([[-0.03, 0.001], [-0.03, -0.035], ...arc(0, -0.035, 0.03, 0.025, Math.PI, TAU, 8).slice(1, -1), [0.03, -0.035], [0.03, 0.001]], '#4e342e')
  p.line([[0.16, -0.165], [0.16, -0.38]], 0.008, '#5d4037')
  p.poly([[0.16, -0.38], [0.31, -0.34], [0.23, -0.315], [0.31, -0.29], [0.16, -0.25]], '#ff7f11')
}

function coin(p: Pen, x: number, y: number) {
  const rx = 0.15
  const ry = 0.05
  const t = 0.04
  p.poly(ellipse(x, y + t, rx, ry), '#b8860b')
  p.poly(rect(x - rx, y, x + rx, y + t), '#c9a227')
  p.poly(ellipse(x, y, rx, ry), GOLD)
  p.poly(ellipse(x, y, rx * 0.72, ry * 0.72), '#f4b942')
}

function coins(p: Pen) {
  for (let i = 0; i < 5; i++) coin(p, -0.14, 0.34 - i * 0.045)
  for (let i = 0; i < 3; i++) coin(p, 0.16, 0.34 - i * 0.045)
  p.dot(0.16, 0.07, 0.14, '#e9a23b')
  p.dot(0.16, 0.07, 0.125, GOLD)
  p.poly(ring(0.16, 0.07, 0.095, 0.012), '#e9a23b')
  for (const [x, y, r] of [
    [-0.36, -0.25, 0.045],
    [-0.05, -0.32, 0.035],
    [0.38, -0.28, 0.04],
    [-0.4, 0.06, 0.03],
  ]) {
    sparkle(p, x, y, r)
  }
}

function book(p: Pen) {
  p.poly([[-0.45, -0.16], [0, -0.1], [0.45, -0.16], [0.45, 0.26], [0, 0.32], [-0.45, 0.26]], '#e9a23b')
  for (const side of [-1, 1]) {
    const m = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * side, y])
    p.poly(m([...curve([-0.42, -0.19], [-0.2, -0.24], [0, -0.14]), [0, 0.27], ...curve([0, 0.27], [-0.2, 0.18], [-0.42, 0.23]).slice(1)]), side < 0 ? '#fffdf5' : '#f4efe1')
    for (let j = 1; j <= 5; j++) p.line(m([[-0.36, -0.15 + 0.065 * j], [-0.07, -0.11 + 0.065 * j]]), 0.008, '#c8bfae')
  }
  p.line([[0, -0.14], [0, 0.27]], 0.01, '#d6ccb5')
  p.line([[0.42, -0.46], [0.21, -0.23]], 0.04, '#264653')
  p.poly([[0.2, -0.25], [0.15, -0.18], [0.23, -0.22]], '#333333')
}

function flowers(p: Pen) {
  const heads: [number, number, number, string, string][] = [
    [-0.2, -0.14, 0.11, '#ff70a6', GOLD],
    [0.22, -0.12, 0.11, '#ff9e00', '#9d0208'],
    [0.02, -0.27, 0.12, '#c77dff', GOLD],
    [-0.06, 0.02, 0.1, '#ffffff', '#ff70a6'],
    [0.12, 0.05, 0.09, '#ff4d6d', GOLD],
  ]
  for (const [x, y] of heads) p.line(curve([0, 0.3], [x * 0.4, (y + 0.3) / 2], [x, y]), 0.014, '#2d6a4f')
  p.poly(leaf(-0.02, 0.18, 0.16, 0.06, -Math.PI / 2 - 0.8), '#40916c')
  p.poly(leaf(0.02, 0.16, 0.16, 0.06, -Math.PI / 2 + 0.8), '#40916c')
  for (const [x, y, r, petal, middle] of heads) flower(p, x, y, r, petal, middle)
  p.poly([[-0.17, 0.14], [0.17, 0.14], [0.05, 0.45], [-0.05, 0.45]], '#ffafcc')
  p.poly([[0, 0.14], [0.17, 0.14], [0.05, 0.45], [0, 0.45]], '#ff8fab')
  p.poly([[0, 0.27], [-0.08, 0.23], [-0.08, 0.31]], '#e63946')
  p.poly([[0, 0.27], [0.08, 0.23], [0.08, 0.31]], '#e63946')
}

function shieldShape(k: number, dy = 0): Pt[] {
  const pts: Pt[] = [
    [0, -0.42],
    [0.32, -0.31],
    [0.32, 0],
    ...curve([0.32, 0], [0.3, 0.3], [0, 0.44]).slice(1),
    ...curve([0, 0.44], [-0.3, 0.3], [-0.32, 0]).slice(1),
    [-0.32, -0.31],
  ]
  return pts.map(([x, y]) => [x * k, y * k + dy])
}

function shield(p: Pen) {
  p.poly(shieldShape(1), WHITE)
  p.poly(shieldShape(0.86, 0.005), '#2a9d8f')
  p.line([[-0.14, 0.01], [-0.03, 0.13], [0.17, -0.13]], 0.065, WHITE)
  sparkle(p, -0.4, -0.3, 0.04, WHITE)
  sparkle(p, 0.42, 0.1, 0.035, WHITE)
}

function gear(p: Pen, ctx: ArtContext) {
  const pts: Pt[] = []
  const seg = TAU / 12
  for (let k = 0; k < 12; k++) {
    const a = k * seg
    for (const [r, f] of [
      [0.32, 0],
      [0.4, 0.15],
      [0.4, 0.5],
      [0.32, 0.65],
    ]) {
      pts.push([Math.cos(a + f * seg) * r, Math.sin(a + f * seg) * r])
    }
  }
  p.poly(pts, '#ffb703')
  p.dot(0, 0, 0.21, '#fb8500')
  p.dot(0, 0, 0.12, ctx.bg)
  sparkle(p, -0.42, -0.4, 0.04, WHITE)
  sparkle(p, 0.42, 0.38, 0.035, WHITE)
}

function tree(p: Pen) {
  p.dot(0, -0.02, 0.4, '#caf0f8', 0.95)
  p.poly(arc(0, 0.44, 0.46, 0.1, Math.PI, TAU, 24), '#52b788')
  p.poly([[-0.045, 0.38], [0.045, 0.38], [0.025, 0.02], [-0.025, 0.02]], '#7f5539')
  p.line([[0, 0.12], [-0.12, -0.02]], 0.025, '#7f5539')
  p.line([[0, 0.08], [0.12, -0.05]], 0.025, '#7f5539')
  for (const [x, y, r, fill] of [
    [0, -0.12, 0.2, '#2d6a4f'],
    [-0.18, -0.04, 0.14, '#40916c'],
    [0.18, -0.04, 0.14, '#40916c'],
    [-0.1, -0.25, 0.13, '#52b788'],
    [0.1, -0.25, 0.13, '#52b788'],
    [0, -0.08, 0.12, '#74c69d'],
  ] as const) {
    p.dot(x, y, r, fill)
  }
  p.poly(leaf(0.3, 0.12, 0.08, 0.035, 0.6), '#52b788')
  p.poly(leaf(-0.32, 0.18, 0.08, 0.035, 2.4), '#52b788')
}

function lotus(p: Pen) {
  p.dot(0, -0.12, 0.22, GOLD, 0.95)
  p.poly(ellipse(0, 0.28, 0.44, 0.08), '#2d6a4f')
  for (const [turn, len, width, fill] of [
    [-1.2, 0.3, 0.14, '#f7a1c4'],
    [1.2, 0.3, 0.14, '#f7a1c4'],
    [-0.6, 0.36, 0.16, '#ff7aa8'],
    [0.6, 0.36, 0.16, '#ff7aa8'],
    [0, 0.44, 0.18, '#ff3d7f'],
  ] as const) {
    p.poly(leaf(0, 0.2, len, width, -Math.PI / 2 + turn), fill)
  }
}

function wheat(p: Pen) {
  const stalks: [Pt, Pt][] = [
    [[-0.04, 0.45], [-0.24, -0.28]],
    [[0.04, 0.45], [0.24, -0.28]],
    [[0, 0.45], [0, -0.36]],
  ]
  p.poly(leaf(-0.02, 0.32, 0.26, 0.06, -Math.PI / 2 - 0.55), '#6a994e')
  p.poly(leaf(0.02, 0.3, 0.26, 0.06, -Math.PI / 2 + 0.55), '#6a994e')
  for (const [base, top] of stalks) {
    p.line([base, top], 0.014, '#c9a227')
    const angle = Math.atan2(top[1] - base[1], top[0] - base[0])
    for (let t = 0.55; t <= 0.951; t += 0.07) {
      const x = base[0] + (top[0] - base[0]) * t
      const y = base[1] + (top[1] - base[1]) * t
      p.poly(leaf(x, y, 0.085, 0.04, angle - 0.55), '#e9b949')
      p.poly(leaf(x, y, 0.085, 0.04, angle + 0.55), '#e9b949')
    }
    p.poly(leaf(top[0], top[1], 0.08, 0.04, angle), '#e9b949')
  }
}

function heartMotif(p: Pen) {
  p.poly(heart(0, 0.3, 0.66), '#e63946')
  p.dot(-0.14, -0.13, 0.05, WHITE, 0.3)
  p.line([[-0.45, 0.02], [-0.2, 0.02], [-0.12, -0.12], [-0.04, 0.16], [0.04, -0.22], [0.1, 0.02], [0.45, 0.02]], 0.025, WHITE)
}

function charkha(p: Pen) {
  const brown = '#5d4037'
  p.line([[-0.1, -0.06], [-0.1, 0.3]], 0.03, brown)
  p.line([[0.36, 0.08], [0.36, 0.3]], 0.02, brown)
  p.poly(rect(-0.44, 0.3, 0.44, 0.36), brown)
  p.line(curve([-0.1, -0.36], [0.2, -0.3], [0.3, 0.065]), 0.006, '#795548')
  p.poly(rect(0.3, 0.05, 0.42, 0.08), '#8d6e63')
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    p.line([[-0.1, -0.06], [-0.1 + Math.cos(a) * 0.28, -0.06 + Math.sin(a) * 0.28]], 0.016, '#6d4c41')
  }
  p.poly(ring(-0.1, -0.06, 0.3, 0.04), '#6d4c41')
  p.poly(ring(-0.1, -0.06, 0.2, 0.012), '#8d6e63')
  p.dot(-0.1, -0.06, 0.045, '#4e342e')
}

function balloons(p: Pen, ctx: ArtContext) {
  const all: [number, number, string][] = [
    [-0.24, -0.2, '#ff006e'],
    [0.24, -0.18, '#3a86ff'],
    [0, -0.3, '#ffbe0b'],
    [-0.1, 0, '#38b000'],
    [0.12, 0.02, '#fb5607'],
  ]
  for (const [x, y] of all) p.line(curve([x, y + 0.18], [x * 0.5, 0.3], [0, 0.44]), 0.006, ctx.ink, 0.8)
  for (const [x, y, fill] of all) {
    p.poly(ellipse(x, y, 0.12, 0.15), fill)
    p.poly([[x, y + 0.145], [x - 0.02, y + 0.18], [x + 0.02, y + 0.18]], fill)
    p.poly(ellipse(x - 0.045, y - 0.06, 0.025, 0.04), WHITE, 0.45)
  }
  sparkle(p, -0.4, 0.2, 0.035)
  sparkle(p, 0.4, 0.22, 0.04)
}

const MOTIFS: Record<PosterMotif, (p: Pen, ctx: ArtContext) => void> = {
  diwali,
  diya,
  kite,
  tricolour,
  gudi,
  rakhi,
  holi,
  crescent: moon,
  xmasTree,
  fireworks,
  modak,
  dandiya,
  aapta,
  belpatra,
  sun,
  sunrise,
  fort,
  coins,
  book,
  flowers,
  shield,
  gear,
  tree,
  lotus,
  wheat,
  heart: heartMotif,
  charkha,
  balloons,
}

/** The drawing of one motif inside `box`. */
export function motifOps(motif: PosterMotif, box: ArtBox, ctx: ArtContext): PosterOp[] {
  const p = pen(box)
  MOTIFS[motif](p, ctx)
  return p.ops
}

// ---------------------------------------------------------------------------------------------------------------
// Top decorations (absolute coordinates, the picture's whole width)

const BUNTING = ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#ef476f'] as const
const TRICOLOUR = ['#ff9933', '#ffffff', '#138808'] as const

/** The decoration across the top and its height (0 for none). `u` is one hundredth of the width. */
export function decorOps(decor: PosterDecor, W: number, u: number, ctx: ArtContext): { ops: PosterOp[]; height: number } {
  const ops: PosterOp[] = []
  const poly = (points: Pt[], fill: string, alpha?: number) => ops.push(alpha === undefined ? { kind: 'polygon', points, fill } : { kind: 'polygon', points, fill, alpha })
  const dot = (cx: number, cy: number, r: number, fill: string) => ops.push({ kind: 'circle', cx, cy, r, fill })
  if (decor === 'toran') {
    poly(stroke([[0, 1.8 * u], [W, 1.8 * u]], 0.5 * u), '#c9a227')
    for (let x = 5 * u, i = 0; x < W; x += 10 * u, i++) {
      poly(leaf(x, 3 * u, 9 * u, 3.4 * u, Math.PI / 2 + (i % 2 === 0 ? 0.12 : -0.12)), i % 2 === 0 ? '#2d6a4f' : '#40916c')
    }
    for (let x = 15 * u; x < W; x += 20 * u) {
      for (const y of [5.5 * u, 8.5 * u, 11.5 * u]) {
        dot(x, y, 1.5 * u, MARIGOLD[0])
        dot(x, y, 0.8 * u, MARIGOLD[2])
      }
    }
    const count = Math.floor((W - 4 * u) / (3.6 * u)) + 1
    for (let i = 0; i < count; i++) {
      const x = 2 * u + ((W - 4 * u) * i) / (count - 1)
      dot(x, 2.2 * u, 2 * u, MARIGOLD[i % 3])
      dot(x, 2.2 * u, 0.9 * u, '#e85d04')
    }
    return { ops, height: 13.5 * u }
  }
  if (decor === 'bunting' || decor === 'tricolourBunting') {
    const colours = decor === 'bunting' ? BUNTING : TRICOLOUR
    const half = W / 2
    const sag = (x: number) => 2 * u + 3 * u * Math.sin((Math.PI * (x % half)) / half)
    const string: Pt[] = Array.from({ length: 41 }, (_, i) => [(W * i) / 40, sag((W * i) / 40)])
    const step = 7 * u
    for (let x = 1.5 * u, i = 0; x + 5 * u <= W; x += step, i++) {
      const a: Pt = [x, sag(x)]
      const b: Pt = [x + 5 * u, sag(x + 5 * u)]
      const tip: Pt = [x + 2.5 * u, Math.max(a[1], b[1]) + 6 * u]
      poly([a, b, tip].map(([px, py]): Pt => [px + 0.3 * u, py + 0.4 * u]), '#000000', 0.1)
      poly([a, b, tip], colours[i % colours.length])
    }
    poly(stroke(string, 0.35 * u), ctx.ink, 0.6)
    return { ops, height: 12 * u }
  }
  return { ops, height: 0 }
}
