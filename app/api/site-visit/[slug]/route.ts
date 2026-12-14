import { createClient } from '@/lib/supabase/server'
import { log } from '@/lib/observability/log'
import { isValidSiteSlug } from '@/lib/validation/setup'
import { isLikelyVisit } from '@/lib/website/visits'

/*
 * Website visits (competitor features stage 16): <slug>.dukaansathi.co.in/visit is rewritten here (proxy.ts). Adds one
 * to today's number of that website through website_count_visit(), which counts only a published website within its
 * paid year and at most WEBSITE_VISITS_DAY_CAP a day. Nothing about the visitor is read beyond what tells a browser
 * from a robot, and nothing about the visitor is stored or logged. Always answers 204 (no shop details either way).
 */

const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request: Request, { params }: RouteContext<'/api/site-visit/[slug]'>) {
  const { slug } = await params
  if (!isValidSiteSlug(slug) || !isLikelyVisit(request.headers)) return done()
  const supabase = await createClient()
  const { error } = await supabase.rpc('website_count_visit', { p_slug: slug })
  if (error) log.error('[site-visit] count', error.code)
  return done()
}
