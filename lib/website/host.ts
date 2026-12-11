import { RESERVED_SITE_SLUGS, SITE_ROOT_DOMAIN } from '@/lib/config/website'
import { isValidSiteSlug } from '@/lib/validation/setup'

/*
 * Shop website addresses (Phase 10, Stage D): <slug>.dukaansathi.co.in serves that shop's public page. Locally,
 * <slug>.localhost does the same (tests). The app's own hosts (apex, www, reserved names) are never a shop.
 */

const ROOTS = [SITE_ROOT_DOMAIN, 'localhost']

/** The shop address in a request's Host header, or null for the app itself. */
export function shopSlugFromHost(host: string | null | undefined): string | null {
  if (!host) return null
  const name = host.toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '')
  for (const root of ROOTS) {
    if (!name.endsWith(`.${root}`)) continue
    const label = name.slice(0, -(root.length + 1))
    if (label.includes('.') || (RESERVED_SITE_SLUGS as readonly string[]).includes(label)) return null
    return isValidSiteSlug(label) ? label : null
  }
  return null
}

/** Internal page that renders a shop website. */
export const shopSitePath = (slug: string) => `/site/${slug}`
