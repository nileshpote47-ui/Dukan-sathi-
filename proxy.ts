import { NextResponse, type NextRequest } from 'next/server'
import { hiddenPageTarget } from '@/lib/config/hidden'
import { VISIT_PATH, visitRoute } from '@/lib/config/website-visits'
import { updateSession } from '@/lib/supabase/proxy'
import { canonicalRedirect } from '@/lib/utils/canonical-host'
import { shopSitePath, shopSlugFromHost } from '@/lib/website/host'

export async function proxy(request: NextRequest) {
  // A shop's website (<slug>.dukaansathi.co.in, Phase 10 Stage D): every path shows that shop's public page.
  // No session work here: shop addresses never carry the app's sign-in cookies.
  const shop = shopSlugFromHost(request.headers.get('host'))
  if (shop) {
    const url = request.nextUrl.clone()
    // Website visits (competitor features stage 16): the visitor's page says "opened" with POST /visit.
    url.pathname = request.method === 'POST' && request.nextUrl.pathname === VISIT_PATH ? visitRoute(shop) : shopSitePath(shop)
    url.search = ''
    return NextResponse.rewrite(url)
  }

  // Old Vercel address → the app's own domain (pages only; API routes stay reachable).
  const target = canonicalRedirect({ url: request.nextUrl, method: request.method, siteUrl: process.env.NEXT_PUBLIC_SITE_URL, vercelEnv: process.env.VERCEL_ENV })
  if (target) return NextResponse.redirect(target, 308)
  // Feature cleanup stage 1: hidden and removed pages send the owner to the page above them.
  const hidden = hiddenPageTarget(request.nextUrl.pathname)
  if (hidden) {
    const url = request.nextUrl.clone()
    url.pathname = hidden
    url.search = ''
    return NextResponse.redirect(url, 307)
  }
  return updateSession(request)
}

export const config = {
  // Run on pages only; skip Next.js internals and static files.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest|mp3)$).*)'],
}
