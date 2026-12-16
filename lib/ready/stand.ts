import type { LanguageCode } from '@/lib/config/languages'
import type { Translate } from '@/lib/i18n'
import { footerLine } from '@/lib/ready/facts'
import { buildJoinCard } from '@/lib/ready/join'
import { normalizeUpiId, upiPayLink } from '@/lib/ready/upi'
import type { PreparedBusiness } from '@/lib/setup/prepared'

/*
 * "QR स्टँड" (competitor features stage 24, from the owner's report 2026-12-15, feature 3). Pure. One A4 sheet for
 * the counter with the shop's own QR codes together: pay by UPI (the saved UPI ID, no amount), a Google review (the
 * saved review link) and "ऑफरसाठी जोडा" (the shop's join page, stage 33; else WhatsApp to the shop's own number with the
 * approved message). Only what the shop saved is used; a QR whose detail is not saved is left out and the page says
 * where to add it. Nothing is generated, stored or sent by the app; the sheet is drawn in the owner's browser.
 */

/** The QR codes a stand can hold, in the order they are printed (paying first: it is what customers look for). */
export const STAND_KINDS = ['pay', 'review', 'join'] as const
export type StandKind = (typeof STAND_KINDS)[number]

export interface StandBlock {
  kind: StandKind
  /** What the QR opens. */
  link: string
  /** Bold, in the shop's colour: what the QR is for. */
  title: string
  /** Under it, bold: the UPI ID, the WhatsApp number, or one line about the review. */
  codeLine: string
  /** Under it, in grey: how to use it. */
  helpLine: string
}

export interface QrStand {
  shopName: string
  /** The pill under the shop's name. */
  heading: string
  /** The shop's phone or place at the bottom. */
  footerLine: string
  /** The QR codes the shop has the details for, in `STAND_KINDS` order. */
  blocks: StandBlock[]
  /** The QR codes left out because a detail is not saved yet (the page says where to add it). */
  missing: StandKind[]
}

type StandBusiness = Pick<PreparedBusiness, 'business_name' | 'whatsapp_number' | 'phone' | 'village' | 'taluka' | 'district'> & {
  upi_id: string | null
}

/**
 * What the stand shows, in the shop's post language (customers read it). `reviewLink` is the saved Google review
 * link, already checked to be Google's own (`googleLink()`), or null.
 */
export function buildQrStand(
  business: StandBusiness,
  reviewLink: string | null,
  t: Translate,
  language: LanguageCode,
  joinUrl: string | null = null,
): QrStand {
  const shopName = business.business_name.replace(/\s+/g, ' ').trim()
  const blocks: StandBlock[] = []

  const upiId = business.upi_id ? normalizeUpiId(business.upi_id) : null
  if (upiId) {
    blocks.push({ kind: 'pay', link: upiPayLink(upiId, shopName), title: t('ready.upi.picture.title'), codeLine: upiId, helpLine: t('ready.upi.picture.apps') })
  }
  if (reviewLink) {
    blocks.push({ kind: 'review', link: reviewLink, title: t('ready.stand.picture.reviewTitle'), codeLine: t('setup.qr.cardLine'), helpLine: t('ready.stand.picture.reviewHelp') })
  }
  const join = buildJoinCard(business, t, language, joinUrl)
  if (join) {
    blocks.push({ kind: 'join', link: join.link, title: join.title, codeLine: join.numberLine, helpLine: join.helpLine })
  }

  const have = new Set(blocks.map((block) => block.kind))
  return {
    shopName,
    heading: t('ready.stand.picture.heading'),
    footerLine: footerLine(business, t, language),
    blocks,
    missing: STAND_KINDS.filter((kind) => !have.has(kind)),
  }
}

/** The blocks the owner kept ticked, in print order. */
export function chosenBlocks(stand: QrStand, chosen: readonly StandKind[]): StandBlock[] {
  return stand.blocks.filter((block) => chosen.includes(block.kind))
}

/** `?show=pay,join` → the kinds named there that are real; an empty or broken value means every kind. */
export function parseStandKinds(value: string | string[] | null | undefined): StandKind[] {
  const raw = Array.isArray(value) ? value.join(',') : (value ?? '')
  const kinds = STAND_KINDS.filter((kind) => raw.split(',').map((part) => part.trim()).includes(kind))
  return kinds.length > 0 ? kinds : [...STAND_KINDS]
}

/** The print page's address for the ticked kinds. */
export function standPrintHref(chosen: readonly StandKind[]): string {
  const kinds = STAND_KINDS.filter((kind) => chosen.includes(kind))
  return `/dashboard/ready/stand/print?show=${kinds.join(',')}`
}
