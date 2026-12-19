import { publicSiteUrl } from '@/lib/config/site'

/*
 * "मित्र दुकानदाराला सांगा" (competitor features stage 3, owner's decisions 2026-12-12). Every shop has a short code and
 * a link. A new shop says who told it (the link, or the code typed by hand) until it pays the Automatic setup fee. When it
 * pays, the shop that told it gets bonus AI post credits — the amount, the yearly limit and the month rule are data
 * in the database (referral_rules), applied only by the signed payment webhook (referral_reward()).
 */

export const REFERRAL_PATH = '/dashboard/refer'
/** The link a shop shares: /r/<code> keeps the code for this many days on the new owner's phone, then opens sign-up. */
export const REFERRAL_COOKIE = 'ds_ref'
export const REFERRAL_COOKIE_DAYS = 30

/** 6 letters/digits without 0, O, 1 and I (same rule as the database). */
export const REFERRAL_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/

/** What was typed or carried by the link, tidied (spaces removed, capital letters), or null when it is not a code. */
export function normalizeReferralCode(raw: string | null | undefined): string | null {
  const code = (raw ?? '').replace(/\s+/g, '').toUpperCase()
  return REFERRAL_CODE_PATTERN.test(code) ? code : null
}

export const referralLink = (code: string) => `${publicSiteUrl()}/r/${code}`

/** What referral_claim() answers. */
export const REFERRAL_CLAIM_OUTCOMES = ['claimed', 'already', 'own', 'invalid', 'too_late', 'no_shop'] as const
export type ReferralClaimOutcome = (typeof REFERRAL_CLAIM_OUTCOMES)[number]
