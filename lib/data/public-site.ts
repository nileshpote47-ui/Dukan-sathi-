import 'server-only'
import { cache } from 'react'
import { isWebsiteTemplate, type WebsiteTemplate } from '@/lib/config/website'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { parseSiteContent, type SiteContent } from '@/lib/website/content'
import { isValidSiteSlug } from '@/lib/validation/setup'

/*
 * What a visitor may see of a shop website (Phase 10, Stage D): only through public_shop_website(), which returns
 * the owner-approved snapshot of a PUBLISHED site, only "closed" for a CLOSED one, and nothing for drafts.
 */

export type PublicSite =
  | { status: 'PUBLISHED'; template: WebsiteTemplate; content: SiteContent; publishedAt: string | null }
  | { status: 'CLOSED' }

export const getPublicSite = cache(async (slug: string): Promise<PublicSite | null> => {
  const clean = slug.trim().toLowerCase()
  if (!isValidSiteSlug(clean)) return null
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('public_shop_website', { p_slug: clean })
  if (error) {
    log.error('[site] read', error.code)
    return null
  }
  const row = data?.[0]
  if (!row) return null
  if (row.status === 'CLOSED') return { status: 'CLOSED' }
  const content = parseSiteContent(row.snapshot)
  if (row.status !== 'PUBLISHED' || !content) return null
  return { status: 'PUBLISHED', template: isWebsiteTemplate(row.template) ? row.template : 'classic', content, publishedAt: row.published_at }
})
