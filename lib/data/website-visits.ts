import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { getWebsiteRow } from '@/lib/data/setup'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { istDateKey } from '@/lib/utils/datetime'
import { summarizeVisits, visitsFromKey, type VisitSummary } from '@/lib/website/visits'

/*
 * Website visits (competitor features stage 16): the signed-in owner's own numbers only (RLS: owner_id = auth.uid()).
 * Null when the website never went online. A failed read shows nothing rather than breaking the page.
 */

export interface WebsiteVisits extends VisitSummary {
  slug: string
  /** Visitors can see the website now (published and within its paid year). */
  open: boolean
}

export const getWebsiteVisits = cache(async (): Promise<WebsiteVisits | null> => {
  const site = await getWebsiteRow()
  if (!site?.published_at) return null
  const user = await requireUser()
  const now = new Date()
  const todayKey = istDateKey(now)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('shop_website_visits')
    .select('day, visits')
    .eq('owner_id', user.id)
    .gte('day', visitsFromKey(todayKey))
  if (error) {
    log.error('[website-visits] read', error.code)
    return null
  }
  const open = site.status === 'PUBLISHED' && (!site.paid_until || Date.parse(site.paid_until) > now.getTime())
  return { slug: site.slug, open, ...summarizeVisits(data ?? [], todayKey, istDateKey(site.published_at)) }
})
