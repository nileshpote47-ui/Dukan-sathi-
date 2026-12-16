/*
 * The shop's join page behind the "join for offers" QR (competitor features stage 33, owner's request 2026-12-16).
 * A customer scans the QR, types their own mobile number and taps "हो, मला ऑफर पाठवा": they are added at once to that
 * shop's "माझे ग्राहक" (consent source 'qr_join'). Mirrors the database (supabase/migrations/*_qr_join.sql): the code
 * pattern, the name length and the list limit (CUSTOMER_LIST_MAX) — change both together (unit test).
 */

/** The join page's path: /j/<code>. */
export const JOIN_PATH = '/j'

/** 8 letters from the alphabet without 0/O and 1/I (= the database check on shop_join_links.code). */
export const JOIN_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/

/** The customer's name on the join page: optional, at most this many letters (= customer_join()). */
export const JOIN_NAME_MAX = 80

/** "abcd 2345" from a hand-typed or scanned address → "ABCD2345"; null when it cannot be a join code. */
export function normalizeJoinCode(value: string | null | undefined): string | null {
  const code = (value ?? '').replace(/\s+/g, '').toUpperCase()
  return JOIN_CODE_PATTERN.test(code) ? code : null
}

/** The join page's full address for the QR. */
export function joinPageUrl(siteUrl: string, code: string): string {
  return `${siteUrl.replace(/\/+$/, '')}${JOIN_PATH}/${code}`
}

/** What customer_join() answers. */
export const JOIN_RESULTS = ['joined', 'full', 'bad_phone', 'bad_name', 'invalid'] as const
export type JoinResult = (typeof JOIN_RESULTS)[number]

/** The join page's answer to the customer, after the server's own checks. */
export type JoinOutcome = JoinResult | 'limited' | 'unavailable' | 'offline'

/** The customer's name, spaces tidied like the database does; '' = no name. */
export function cleanJoinName(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}
