import 'server-only'
import { websiteYear } from '@/lib/billing/products'
import { isLanguageCode, DEFAULT_LANGUAGE, type LanguageCode } from '@/lib/config/languages'
import { siteUrlFor } from '@/lib/config/website'
import { getBrandKit } from '@/lib/data/brand-kit'
import { getWebsiteRow } from '@/lib/data/setup'
import type { Tables } from '@/types/database'

/*
 * What the ready pictures need from the shop (competitor features stage 2), read for the signed-in owner only
 * (DAL + RLS): the Brand Kit colours and a short-lived logo link, the language the pictures are written in, and the
 * website link while the website is open to visitors.
 */

export interface ReadyBrand {
  colors: { primary: string; accent: string }
  /** Short-lived signed link to the owner's logo, or null. */
  logoUrl: string | null
}

export async function getReadyBrand(): Promise<ReadyBrand> {
  const kit = await getBrandKit()
  return { colors: { primary: kit.primary, accent: kit.accent }, logoUrl: kit.logoUrl }
}

/** Customers read these pictures: they are written in the shop's post language (else the owner's app language). */
export function pictureLanguage(business: Pick<Tables<'businesses'>, 'content_language'>, profile: Pick<Tables<'profiles'>, 'preferred_language'> | null): LanguageCode {
  return [business.content_language, profile?.preferred_language].find((code): code is LanguageCode => Boolean(code && isLanguageCode(code))) ?? DEFAULT_LANGUAGE
}

/** The shop's website address while visitors can open it (published and inside its paid year), else null. */
export async function getOpenWebsiteUrl(now: Date = new Date()): Promise<string | null> {
  const site = await getWebsiteRow()
  if (!site || site.status !== 'PUBLISHED') return null
  return websiteYear(site, now).kind === 'running' ? siteUrlFor(site.slug) : null
}
