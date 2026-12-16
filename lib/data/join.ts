import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { joinPageUrl, normalizeJoinCode } from '@/lib/config/join'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { log } from '@/lib/observability/log'
import { joinNumber, placeLine } from '@/lib/ready/join'
import { createClient } from '@/lib/supabase/server'
import { siteUrl } from '@/services/publishing/env'

/*
 * The shop's join page behind the "join for offers" QR (competitor features stage 33). The owner's side reads only
 * the owner's own rows (DAL + owner filter + RLS); the customer's side (signed out) reads only what the printed QR
 * picture already shows, through public_join_shop().
 */

/** The owner's join code, made on first use; null when it cannot be made now (the old WhatsApp QR is shown then). */
export const getJoinCode = cache(async (): Promise<string | null> => {
  await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('join_link_my_code', {})
  if (error) {
    log.error('[join] code', error.code)
    return null
  }
  return normalizeJoinCode(data)
})

/** The owner's join page address for the QR, or null (see getJoinCode). */
export async function getJoinPageUrl(): Promise<string | null> {
  const code = await getJoinCode()
  return code ? joinPageUrl(siteUrl(), code) : null
}

/** How many of the owner's customers joined through the join page (shown to the owner as proof it works). */
export const countQrJoins = cache(async (): Promise<number> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { count, error } = await supabase
    .from('whatsapp_contacts')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', user.id)
    .eq('opt_in_source', 'qr_join')
  if (error) {
    log.error('[join] count', error.code)
    return 0
  }
  return count ?? 0
})

export interface JoinShop {
  code: string
  shopName: string
  /** Village, else taluka, else district (in the shop's language). */
  place: string | null
  /** The shop's WhatsApp, else phone, as +91…; null when neither is usable. */
  number: string | null
  /** The QR picture's language: the shop's post language, else the owner's app language. */
  language: LanguageCode
}

/** The join page's shop, for a signed-out customer; null for an unknown, old or unfinished shop's code. */
export const getJoinShop = cache(async (rawCode: string): Promise<JoinShop | null> => {
  const code = normalizeJoinCode(rawCode)
  if (!code) return null
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('public_join_shop', { p_code: code })
  if (error) {
    log.error('[join] shop', error.code)
    return null
  }
  const row = data?.[0]
  if (!row) return null
  // Same as the QR picture (pictureLanguage()): the shop's post language, else the owner's app language.
  const language: LanguageCode = row.content_language && isLanguageCode(row.content_language) ? row.content_language : DEFAULT_LANGUAGE
  return {
    code,
    shopName: row.shop_name.replace(/\s+/g, ' ').trim(),
    place: placeLine(row, language) || null,
    number: joinNumber({ whatsapp_number: row.whatsapp_number, phone: row.phone }),
    language,
  }
})
