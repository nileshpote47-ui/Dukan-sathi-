import { z } from 'zod'
import {
  GOOGLE_MAPS_LINK_HOSTS,
  GOOGLE_REVIEW_LINK_HOSTS,
  SETUP_QUESTION_MAX_CHARS,
  SETUP_QUESTION_TOPICS,
  SETUP_STEPS,
} from '@/lib/config/setup'
import { RESERVED_SITE_SLUGS, SITE_SLUG_MAX, SITE_SLUG_MIN, WEBSITE_TEMPLATES } from '@/lib/config/website'
import { msg } from './fields'

/*
 * The setup journey (Phase 10, Stage D). Every value is checked again here on the server. Links must be Google's
 * own (a Maps link for the shop, a review link for the Review QR); nothing else is accepted, so "Done" means the
 * owner really gave us their shop's Google link.
 */

const LINK_MAX = 300

/** Parses an https link on one of the given hosts (and path prefix). Returns the cleaned link, or null. */
export function googleLink(value: string, hosts: Record<string, string | null>): string | null {
  const text = value.trim()
  if (!text || text.length > LINK_MAX) return null
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
  const host = url.hostname.toLowerCase()
  if (!(host in hosts)) return null
  const prefix = hosts[host]
  if (prefix && !url.pathname.startsWith(prefix)) return null
  if (!prefix && url.pathname.length < 2) return null
  url.hash = ''
  return url.toString()
}

export const isGoogleMapsLink = (value: string | null | undefined) => Boolean(value && googleLink(value, GOOGLE_MAPS_LINK_HOSTS))
export const isGoogleReviewLink = (value: string | null | undefined) => Boolean(value && googleLink(value, GOOGLE_REVIEW_LINK_HOSTS))

const linkSchema = (hosts: Record<string, string | null>, message: string) =>
  z
    .string(msg('validation.required'))
    .trim()
    .min(1, msg('validation.required'))
    .transform((value, ctx) => {
      const link = googleLink(value, hosts)
      if (!link) {
        ctx.addIssue({ code: 'custom', message })
        return z.NEVER
      }
      return link
    })

export const googleMapsLinkSchema = z.object({ link: linkSchema(GOOGLE_MAPS_LINK_HOSTS, msg('setup.google.linkInvalid')) })
export const reviewLinkSchema = z.object({ link: linkSchema(GOOGLE_REVIEW_LINK_HOSTS, msg('setup.qr.linkInvalid')) })

export const laterSchema = z.object({ step: z.enum(SETUP_STEPS), later: z.boolean() })

/** A website address: lowercase letters, digits and single hyphens, not a reserved name. */
export const SITE_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/

export function isValidSiteSlug(slug: string): boolean {
  return (
    slug.length >= SITE_SLUG_MIN &&
    slug.length <= SITE_SLUG_MAX &&
    SITE_SLUG_PATTERN.test(slug) &&
    !slug.includes('--') &&
    !(RESERVED_SITE_SLUGS as readonly string[]).includes(slug)
  )
}

export const siteSlugSchema = z
  .string(msg('validation.required'))
  .trim()
  .toLowerCase()
  .refine(isValidSiteSlug, msg('setup.website.slugInvalid', { min: SITE_SLUG_MIN, max: SITE_SLUG_MAX }))

export const websiteDraftSchema = z.object({
  slug: siteSlugSchema,
  template: z.enum(WEBSITE_TEMPLATES, msg('validation.required')),
})

export const setupQuestionSchema = z.object({
  topic: z.enum(SETUP_QUESTION_TOPICS),
  question: z
    .string(msg('validation.required'))
    .trim()
    .min(3, msg('validation.tooShort', { min: 3 }))
    .max(SETUP_QUESTION_MAX_CHARS, msg('validation.tooLong', { max: SETUP_QUESTION_MAX_CHARS })),
})
