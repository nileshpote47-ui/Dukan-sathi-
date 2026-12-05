import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/proxy'
import { canonicalRedirect } from '@/lib/utils/canonical-host'

export async function proxy(request: NextRequest) {
  // Old Vercel address → the app's own domain (pages only; API routes stay reachable).
  const target = canonicalRedirect({ url: request.nextUrl, method: request.method, siteUrl: process.env.NEXT_PUBLIC_SITE_URL, vercelEnv: process.env.VERCEL_ENV })
  if (target) return NextResponse.redirect(target, 308)
  return updateSession(request)
}

export const config = {
  // Run on pages only; skip Next.js internals and static files.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest|mp3)$).*)'],
}
