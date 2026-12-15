import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { liteTabFor } from '@/lib/config/navigation'
import { QR_PRINT_SIZE, READY_TOOLS, readyToolPath } from '@/lib/config/ready'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import type { MeasureText, PosterOp } from '@/lib/media/poster-layout'
import { PROFILE_RETURN_TARGETS, returnHref, stepHref } from '@/lib/profile/journey'
import { readyFileName } from '@/lib/ready/facts'
import { layoutQrCard, layoutQrStand } from '@/lib/ready/layouts'
import { buildQrStand, chosenBlocks, parseStandKinds, STAND_KINDS, standPrintHref } from '@/lib/ready/stand'
import { qrMatrix } from '@/lib/setup/qr'

/*
 * Competitor features, stage 24 (from the owner's report 2026-12-15, feature 3): "QR स्टँड". The shop's UPI, Google
 * review and "ऑफरसाठी जोडा" QR codes together on one A4 sheet, only from what the shop saved. Drawn in the browser;
 * nothing generated, stored or sent; no credit.
 */

const measure: MeasureText = (text, size) => [...text].length * size * 0.5
const colors = { primary: '#1f4fd1', accent: '#f59e0b' }
const texts = (ops: PosterOp[]) => ops.flatMap((op) => (op.kind === 'text' ? op.lines : []))
const inside = (ops: PosterOp[], W: number, H: number) =>
  ops.every((op) => {
    if (op.kind === 'rect') return op.x >= -1 && op.y >= -1 && op.x + op.w <= W + 1 && op.y + op.h <= H + 1
    if (op.kind === 'text') return op.y >= 0 && op.y <= H
    return true
  })

const REVIEW = 'https://g.page/r/abc/review'
const shop = { business_name: '  श्री  गणेश किराणा ', whatsapp_number: null, phone: '98220 12345', village: 'Shirur', taluka: null, district: 'Pune', upi_id: 'ganesh@okaxis' }
const mrT = getTranslator('mr')

describe('buildQrStand', () => {
  it('has every QR the shop saved, in print order, with approved words in the post language', () => {
    const stand = buildQrStand(shop, REVIEW, mrT, 'mr')
    expect(stand.shopName).toBe('श्री गणेश किराणा')
    expect(stand.heading).toBe('इथे स्कॅन करा')
    expect(stand.blocks.map((b) => b.kind)).toEqual(['pay', 'review', 'join'])
    expect(stand.missing).toEqual([])
    const [pay, review, join] = stand.blocks
    expect(pay.link).toBe('upi://pay?pa=ganesh@okaxis&cu=INR')
    expect(pay.codeLine).toBe('ganesh@okaxis')
    expect(pay.title).toBe(mr['ready.upi.picture.title'])
    expect(review.link).toBe(REVIEW)
    expect(review.title).toBe('Google वर review द्या')
    expect(review.codeLine).toBe(mr['setup.qr.cardLine'])
    expect(join.link).toMatch(/^https:\/\/wa\.me\/919822012345\?text=/)
    expect(join.codeLine).toContain('98220 12345')
    expect(stand.footerLine).toContain('98220 12345')
  })

  it('leaves out a QR whose detail is not saved, and says which', () => {
    const none = buildQrStand({ ...shop, upi_id: null, phone: null }, null, mrT, 'mr')
    expect(none.blocks).toEqual([])
    expect(none.missing).toEqual(['pay', 'review', 'join'])
    const some = buildQrStand({ ...shop, upi_id: 'NOT A UPI' }, REVIEW, mrT, 'mr')
    expect(some.blocks.map((b) => b.kind)).toEqual(['review', 'join'])
    expect(some.missing).toEqual(['pay'])
  })

  it('never asks only for good reviews on the stand', () => {
    for (const words of [en, mr, hi]) {
      for (const key of ['ready.stand.picture.reviewTitle', 'ready.stand.picture.reviewHelp', 'setup.qr.cardLine'] as const) {
        expect(words[key]).not.toMatch(/happy|satisf|5[- ]?star|good review|समाधानी|खूश|ख़ुश|खुश|आवडल|पसंद/i)
      }
    }
  })

  it('reads the chosen QR codes from the print address, ignoring anything else', () => {
    expect(parseStandKinds('pay,join')).toEqual(['pay', 'join'])
    expect(parseStandKinds('join,pay,evil')).toEqual(['pay', 'join'])
    expect(parseStandKinds(['review'])).toEqual(['review'])
    expect(parseStandKinds('')).toEqual([...STAND_KINDS])
    expect(parseStandKinds(undefined)).toEqual([...STAND_KINDS])
    expect(parseStandKinds('<script>')).toEqual([...STAND_KINDS])
    expect(standPrintHref(['join', 'pay'])).toBe('/dashboard/ready/stand/print?show=pay,join')
    const stand = buildQrStand({ ...shop, upi_id: null }, REVIEW, mrT, 'mr')
    expect(chosenBlocks(stand, ['pay', 'join']).map((b) => b.kind)).toEqual(['join'])
  })
})

describe('layoutQrStand', () => {
  const stand = buildQrStand(shop, REVIEW, mrT, 'mr')
  const blocks = stand.blocks.map((b) => ({ ...b, qr: qrMatrix(b.link) }))
  const base = { width: QR_PRINT_SIZE.width, height: QR_PRINT_SIZE.height, shopName: stand.shopName, heading: stand.heading, footerLine: stand.footerLine, colors, measure }

  it('draws every chosen QR with its words inside the A4 page, logo or not', () => {
    for (const count of [2, 3]) {
      for (const hasLogo of [false, true]) {
        const layout = layoutQrStand({ ...base, blocks: blocks.slice(0, count), hasLogo })
        expect(layout.width).toBe(1240)
        expect(layout.height).toBe(1754)
        expect(inside(layout.ops, 1240, 1754)).toBe(true)
        const words = texts(layout.ops).join(' ')
        expect(words).toContain('इथे स्कॅन करा')
        for (const block of blocks.slice(0, count)) expect(words).toContain(block.codeLine.split(' ')[0])
        expect(layout.ops.some((op) => op.kind === 'logo')).toBe(hasLogo)
      }
    }
  })

  it('prints every square of every QR large enough to scan (at least 0.6 mm on A4), denser QR codes larger', () => {
    for (const hasLogo of [false, true]) {
      const layout = layoutQrStand({ ...base, blocks, hasLogo })
      // Each QR's white box is a white square; A4 is 210 mm wide = 1240 px. Two quiet squares each side (qrOps).
      const squares = layout.ops
        .filter((op): op is Extract<PosterOp, { kind: 'rect' }> => op.kind === 'rect' && op.fill === '#ffffff' && Math.abs(op.w - op.h) < 0.01)
        .sort((a, b) => a.y - b.y)
      expect(squares).toHaveLength(3)
      squares.forEach((square, i) => {
        const mmPerSquare = (square.w / (blocks[i].qr.size + 4) / 1240) * 210
        expect(mmPerSquare, blocks[i].kind).toBeGreaterThanOrEqual(0.6)
        expect((square.w / 1240) * 210, blocks[i].kind).toBeGreaterThanOrEqual(35)
      })
      // The dense join QR (WhatsApp link with the message) is drawn larger than the UPI QR; boxes never overlap.
      expect(blocks[2].qr.size).toBeGreaterThan(blocks[0].qr.size)
      expect(squares[2].w).toBeGreaterThan(squares[0].w)
      for (let i = 1; i < squares.length; i++) expect(squares[i].y).toBeGreaterThanOrEqual(squares[i - 1].y + squares[i - 1].h)
    }
  })

  it('keeps every card\'s words inside its card, even on a three-QR sheet with long words', () => {
    const longer = blocks.map((b) => ({ ...b, helpLine: `${b.helpLine} ${b.helpLine}` }))
    for (const set of [blocks, longer]) {
      for (const hasLogo of [false, true]) {
        const layout = layoutQrStand({ ...base, blocks: set, hasLogo })
        const cards = layout.ops.filter((op): op is Extract<PosterOp, { kind: 'rect' }> => op.kind === 'rect' && op.fill === '#ffffff' && op.w > op.h)
        expect(cards).toHaveLength(set.length)
        for (const card of cards) {
          const words = layout.ops.filter((op): op is Extract<PosterOp, { kind: 'text' }> => op.kind === 'text' && op.y >= card.y && op.y < card.y + card.h)
          expect(words).toHaveLength(3)
          for (const op of words) expect(op.y + op.lines.length * op.size * op.lineHeight).toBeLessThanOrEqual(card.y + card.h + 0.01)
        }
      }
    }
  })

  it('keeps the UPI ID on one line, smaller, rather than breaking it', () => {
    const upi = [{ ...blocks[0], codeLine: 'ganesh.kirana.general@okaxis' }, blocks[2]]
    const layout = layoutQrStand({ ...base, blocks: upi, hasLogo: false })
    const op = layout.ops.find((o) => o.kind === 'text' && o.lines.join('').includes('okaxis'))
    expect(op && op.kind === 'text' && op.lines).toEqual(['ganesh.kirana.general@okaxis'])
  })

  it('draws one QR alone as the usual big counter QR', () => {
    const one = layoutQrStand({ ...base, blocks: [blocks[0]], hasLogo: false })
    const card = layoutQrCard({ ...base, title: blocks[0].title, codeLine: blocks[0].codeLine, helpLine: blocks[0].helpLine, qr: blocks[0].qr, hasLogo: false })
    expect(one.ops).toEqual(card.ops)
  })

  it('cuts very long words instead of running off the page', () => {
    const long = blocks.map((b) => ({ ...b, title: b.title.repeat(6), helpLine: b.helpLine.repeat(6) }))
    const layout = layoutQrStand({ ...base, shopName: 'खूप मोठं नाव '.repeat(10), blocks: long, hasLogo: false })
    expect(inside(layout.ops, 1240, 1754)).toBe(true)
    for (const op of layout.ops) if (op.kind === 'text') expect(op.lines.length).toBeLessThanOrEqual(3)
  })
})

describe('where it lives and what it never does', () => {
  it('is a ready tool after the join QR, on the Lite Home tab', () => {
    expect(READY_TOOLS[READY_TOOLS.length - 1]).toBe('stand')
    expect(readyToolPath('stand')).toBe('/dashboard/ready/stand')
    expect(liteTabFor('/dashboard/ready/stand')).toBe('/dashboard')
    expect(liteTabFor('/dashboard/ready/stand/print')).toBe('/dashboard')
    expect(readyFileName('Shree Ganesh', 'qr-stand', 'png')).toBe('Shree-Ganesh-qr-stand.png')
  })

  it('adding the WhatsApp number comes back to the stand', () => {
    expect(PROFILE_RETURN_TARGETS).toContain('stand')
    expect(returnHref('stand')).toBe('/dashboard/ready/stand')
    expect(stepHref('contact', 'stand')).toBe('/profile/contact?back=stand')
  })

  it('uses no AI, no credit, no server write; pages check the session', () => {
    const page = readFileSync('app/dashboard/ready/stand/page.tsx', 'utf8')
    const print = readFileSync('app/dashboard/ready/stand/print/page.tsx', 'utf8')
    const maker = readFileSync('components/ready/stand-maker.tsx', 'utf8')
    const lib = readFileSync('lib/ready/stand.ts', 'utf8')
    for (const source of [page, print, maker, lib]) {
      expect(source).not.toMatch(/services\/ai|generateMarketingContent|withUsage|reserveUsage|use server|\.insert\(|\.update\(|\.rpc\(|fetch\(/)
    }
    expect(page).toContain('requireOnboardedBusiness()')
    expect(print).toContain('requireOnboardedBusiness()')
    // The review link is only the saved one, checked to be Google's own.
    expect(page).toContain('googleLink(state.setup.google_review_url, GOOGLE_REVIEW_LINK_HOSTS)')
    expect(print).toContain('googleLink(state.setup.google_review_url, GOOGLE_REVIEW_LINK_HOSTS)')
  })

  it('has every new word in Marathi and Hindi', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('ready.stand.'))
    expect(keys.length).toBe(19)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], key).toBeTruthy()
      expect(hi[key as keyof typeof hi], key).toBeTruthy()
    }
  })
})
