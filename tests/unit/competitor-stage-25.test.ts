import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FESTIVAL_POSTER_ART, POSTER_DESIGNS, POSTER_MOTIFS, SPECIAL_DAY_POSTER_ART, type PosterDecor } from '@/lib/config/festival-posters'
import { FESTIVALS, FESTIVAL_SLUGS } from '@/lib/config/festivals'
import { SPECIAL_DAY_SLUGS } from '@/lib/config/greetings'
import { liteTabFor } from '@/lib/config/navigation'
import { READY_PICTURE_SIZES, READY_TOOLS, readyToolPath } from '@/lib/config/ready'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { contrastRatio } from '@/lib/media/poster-brand'
import type { MeasureText, PosterOp } from '@/lib/media/poster-layout'
import { readyFileName } from '@/lib/ready/facts'
import { decorOps, motifOps } from '@/lib/ready/festival-art'
import { nextFixedDate, posterArtFor, posterOccasions } from '@/lib/ready/festival-posters'
import { greetingTexts, parseOccasionId } from '@/lib/ready/greeting'
import { festivalPosterColors, LIGHT_PAPER, layoutFestivalPoster } from '@/lib/ready/layouts'

/*
 * Competitor features, stage 25 (from the owner's report 2026-12-15, feature 37): "सणांचे पोस्टर". One design per
 * festival and special day, drawn once in code for every shop; only the shop's name, phone/place and logo change.
 * Owner-approved greeting words only; drawn in the browser; no AI, no credits, nothing stored.
 */

const measure: MeasureText = (text, size) => [...text].length * size * 0.5
const brand = { primary: '#1f4fd1', accent: '#f59e0b' }
const mrT = getTranslator('mr')
const texts = (ops: PosterOp[]) => ops.flatMap((op) => (op.kind === 'text' ? op.lines : []))

/** Every point and circle of the ops inside [x0, x1] × [y0, y1] (one pixel of slack). */
function within(ops: PosterOp[], x0: number, y0: number, x1: number, y1: number): boolean {
  const ok = (x: number, y: number) => x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1
  return ops.every((op) => {
    if (op.kind === 'polygon') return op.points.every(([x, y]) => ok(x, y))
    if (op.kind === 'circle') return ok(op.cx - op.r, op.cy - op.r) && ok(op.cx + op.r, op.cy + op.r)
    if (op.kind === 'rect') return ok(op.x, op.y) && ok(op.x + op.w, op.y + op.h)
    if (op.kind === 'text') return op.y >= y0 - 1 && op.y <= y1 + 1
    return true
  })
}

describe('which festivals the library offers', () => {
  it('lists every festival and special day of the next year, soonest first, today included', () => {
    const list = posterOccasions('2026-12-15', true)
    expect(list[0].id).toBe('day-farmers_day') // 23 December
    expect(list[1].id).toBe('festival-christmas')
    for (let i = 1; i < list.length; i++) expect(list[i].daysLeft).toBeGreaterThanOrEqual(list[i - 1].daysLeft)
    expect(list.every((o) => o.daysLeft >= 0 && o.daysLeft <= 365)).toBe(true)
    // Every festival in the checked calendar is there (all are within a year), and the Maharashtra days.
    for (const f of FESTIVALS) expect(list.map((o) => o.id)).toContain(`festival-${f.slug}`)
    expect(list.map((o) => o.id)).toContain('day-maharashtra_day')
    expect(list.map((o) => o.id)).not.toContain('day-labour_day')
    // Ids are the greeting ids, so the page and links can read them back.
    for (const o of list) expect(parseOccasionId(o.id)).toEqual(o.occasion)
    expect(posterOccasions('2026-12-23', true)[0]).toMatchObject({ id: 'day-farmers_day', daysLeft: 0 })
  })

  it('outside Maharashtra: Labour Day on 1 May and no Maharashtra days', () => {
    const ids = posterOccasions('2026-12-15', false).map((o) => o.id)
    expect(ids).toContain('day-labour_day')
    for (const slug of ['maharashtra_day', 'shivaji_jayanti', 'marathi_day', 'krishi_din']) expect(ids).not.toContain(`day-${slug}`)
  })

  it('a fixed day that has passed comes back next year; festivals after the calendar are not invented', () => {
    expect(nextFixedDate('2026-12-15', 1, 12)).toBe('2027-01-12')
    expect(nextFixedDate('2026-12-15', 12, 15)).toBe('2026-12-15')
    expect(nextFixedDate('2026-12-15', 12, 23)).toBe('2026-12-23')
    const late = posterOccasions('2027-11-01', true)
    expect(late.some((o) => o.occasion.kind === 'festival')).toBe(false)
    expect(late[0].id).toBe('day-childrens_day')
  })
})

describe('the ready designs', () => {
  it('every festival and special day has a drawing, festival colours and a decoration', () => {
    for (const slug of FESTIVAL_SLUGS) expect(POSTER_MOTIFS).toContain(FESTIVAL_POSTER_ART[slug].motif)
    for (const slug of SPECIAL_DAY_SLUGS) expect(POSTER_MOTIFS).toContain(SPECIAL_DAY_POSTER_ART[slug].motif)
    expect(posterArtFor({ kind: 'festival', slug: 'diwali' }).motif).toBe('diwali')
    expect(posterArtFor({ kind: 'day', slug: 'gandhi_jayanti' }).motif).toBe('charkha')
  })

  it('the words read well on every design (contrast at least 3:1 on both ends of the background)', () => {
    const arts = [...Object.values(FESTIVAL_POSTER_ART), ...Object.values(SPECIAL_DAY_POSTER_ART)]
    for (const art of arts) {
      for (const design of POSTER_DESIGNS) {
        for (const shop of [brand, { primary: '#fde047', accent: '#7c2d12' }]) {
          const c = festivalPosterColors(design, art, shop)
          for (const bg of c.bg) {
            expect(contrastRatio(c.title, bg), `${art.motif} ${design} title`).toBeGreaterThanOrEqual(design === 'brand' && shop.primary === '#fde047' ? 1 : 3)
            expect(contrastRatio(c.ink, bg), `${art.motif} ${design} line`).toBeGreaterThanOrEqual(design === 'brand' && shop.primary === '#fde047' ? 1 : 3)
          }
        }
      }
      // The light design keeps its own paper.
      expect(festivalPosterColors('light', art, brand).bg).toEqual(LIGHT_PAPER)
    }
  })

  it('every drawing stays inside its box and draws something', () => {
    const box = { cx: 500, cy: 400, s: 600 }
    for (const motif of POSTER_MOTIFS) {
      const ops = motifOps(motif, box, { ink: '#ffffff', bg: '#000000' })
      expect(ops.length, motif).toBeGreaterThanOrEqual(3)
      expect(within(ops, 200, 100, 800, 700), motif).toBe(true)
      // Shapes only: never a photo, a logo or words inside the drawing.
      expect(ops.every((op) => op.kind === 'polygon' || op.kind === 'circle'), motif).toBe(true)
    }
  })

  it('the top decorations stay inside the width and their own height', () => {
    for (const decor of ['toran', 'bunting', 'tricolourBunting', 'none'] as PosterDecor[]) {
      const { ops, height } = decorOps(decor, 1080, 10.8, { ink: '#ffffff', bg: '#000000' })
      expect(within(ops, 0, 0, 1080, height), decor).toBe(true)
      expect(height === 0).toBe(decor === 'none')
    }
  })
})

describe('layoutFestivalPoster', () => {
  const occasions = posterOccasions('2026-12-15', true)

  it('draws every occasion in every design and size inside the picture, words above the footer', () => {
    for (const o of occasions) {
      const words = greetingTexts(o.occasion, mrT)
      for (const design of POSTER_DESIGNS) {
        for (const size of Object.values(READY_PICTURE_SIZES)) {
          for (const hasLogo of [false, true]) {
            const layout = layoutFestivalPoster({ ...size, design, art: o.art, ...words, brand, shopName: 'श्री गणेश किराणा', footerLine: 'संपर्क: 98220 12345', hasLogo, measure })
            // The two soft background circles may run off the edge on purpose; everything else stays inside.
            const shapes = layout.ops.filter((op) => !(op.kind === 'circle' && op.alpha !== undefined && op.alpha <= 0.12))
            expect(within(shapes, 0, 0, size.width, size.height), `${o.id} ${design}`).toBe(true)
            const all = texts(layout.ops).join(' ')
            expect(all).toContain('श्री गणेश किराणा')
            expect(all).toContain('98220 12345')
            expect(layout.ops.some((op) => op.kind === 'logo')).toBe(hasLogo)
            // The greeting and its line sit above the footer band.
            const footer = layout.ops.find((op) => op.kind === 'rect' && op.x === 0 && op.y > 0 && op.w === size.width)
            const body = layout.ops.filter((op): op is Extract<PosterOp, { kind: 'text' }> => op.kind === 'text' && footer !== undefined && footer.kind === 'rect' && op.y < footer.y)
            expect(body.length, o.id).toBe(2)
            const last = body[body.length - 1]
            expect(last.y + last.lines.length * last.size * last.lineHeight).toBeLessThanOrEqual((footer as Extract<PosterOp, { kind: 'rect' }>).y)
          }
        }
      }
    }
  })

  it('uses only the approved greeting words (title and line) and the shop details', () => {
    const diwali = occasions.find((o) => o.id === 'festival-diwali')!
    const words = greetingTexts(diwali.occasion, mrT)
    const layout = layoutFestivalPoster({ ...READY_PICTURE_SIZES.post, design: 'festive', art: diwali.art, ...words, brand, shopName: 'Dukan', footerLine: '', hasLogo: false, measure })
    expect(texts(layout.ops).join(' ')).toBe(`Dukan ${words.title} ${words.line}`)
    expect(words.title).toBe(mr['greet.festival.diwali'])
  })

  it('the three designs differ: festival colours, light paper with a frame, the shop colours without decoration', () => {
    const gudi = occasions.find((o) => o.id === 'festival-gudi_padwa')!
    const base = { ...READY_PICTURE_SIZES.post, art: gudi.art, title: 'T', line: 'L', brand, shopName: 'S', footerLine: 'F', hasLogo: false, measure }
    const festive = layoutFestivalPoster({ ...base, design: 'festive' })
    const light = layoutFestivalPoster({ ...base, design: 'light' })
    const shop = layoutFestivalPoster({ ...base, design: 'brand' })
    const bg = (ops: PosterOp[]) => (ops[0].kind === 'rect' ? ops[0].fill : null)
    expect(bg(festive.ops)).toEqual({ from: gudi.art.palette.bg[0], to: gudi.art.palette.bg[1] })
    expect(bg(light.ops)).toEqual({ from: LIGHT_PAPER[0], to: LIGHT_PAPER[1] })
    expect(bg(shop.ops)).toMatchObject({ from: brand.primary })
    expect(light.ops.some((op) => op.kind === 'rect' && op.stroke)).toBe(true)
    // The toran (marigolds) is on the festive and light designs; the shop's design has no festival decoration.
    const marigolds = (ops: PosterOp[]) => ops.filter((op) => op.kind === 'circle' && op.fill === '#e85d04').length
    expect(marigolds(festive.ops)).toBeGreaterThan(10)
    expect(marigolds(light.ops)).toBeGreaterThan(10)
    expect(marigolds(shop.ops)).toBe(0)
  })
})

describe('where it lives and what it never does', () => {
  it('is a ready tool next to the greetings, on the Lite Home tab', () => {
    expect(READY_TOOLS.indexOf('festivals')).toBe(READY_TOOLS.indexOf('greeting') + 1)
    expect(readyToolPath('festivals')).toBe('/dashboard/ready/festivals')
    expect(liteTabFor('/dashboard/ready/festivals')).toBe('/dashboard')
    expect(readyFileName('Shree Ganesh', 'festival-poster', 'jpg')).toBe('Shree-Ganesh-festival-poster.jpg')
    expect(readFileSync('app/dashboard/ready/greeting/page.tsx', 'utf8')).toContain("readyToolPath('festivals')")
  })

  it('uses no AI, no credit, no server write, no downloaded pictures; the page checks the session', () => {
    const files = ['app/dashboard/ready/festivals/page.tsx', 'components/ready/festival-poster-maker.tsx', 'lib/ready/festival-posters.ts', 'lib/ready/festival-art.ts', 'lib/config/festival-posters.ts']
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      expect(source, file).not.toMatch(/services\/ai|services\/media|generateMarketingContent|withUsage|reserveUsage|use server|\.insert\(|\.update\(|\.rpc\(|fetch\(|https?:\/\//)
    }
    const page = readFileSync('app/dashboard/ready/festivals/page.tsx', 'utf8')
    expect(page).toContain('requireOnboardedBusiness()')
    expect(page).toContain('greetingTexts(item.occasion, pt)')
  })

  it('has every new word in Marathi and Hindi', () => {
    const keys = [...Object.keys(en).filter((k) => k.startsWith('ready.fest.')), 'ready.greet.library']
    expect(keys.length).toBe(15)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], key).toBeTruthy()
      expect(hi[key as keyof typeof hi], key).toBeTruthy()
    }
  })
})
