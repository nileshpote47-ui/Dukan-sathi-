import { NextResponse } from 'next/server'
import { getBusiness, getCurrentUser } from '@/lib/auth/dal'
import { CONNECTOR_CHANNELS, isChannel, isConnectorId } from '@/lib/config/publishing'
import { allowedChannels, freeSlots, limitsPerChannel } from '@/lib/billing/channels'
import { setupReturnPath } from '@/lib/config/setup'
import { getBillingOverview } from '@/lib/data/billing'
import { listSocialAccounts } from '@/lib/data/publishing'
import { createOAuthState, isOAuthReturn, OAUTH_COOKIE } from '@/services/publishing/connect'
import { isPublishingReady, redirectUriFor, siteUrl } from '@/services/publishing/env'
import { allowRequest } from '@/lib/security/rate-limit'
import { getConnector } from '@/services/publishing/registry'

/*
 * GET /api/social/<connector>/connect — start the platform's authorization (OAuth) for the
 * signed-in owner. The state + PKCE verifier go into a signed httpOnly cookie.
 * WhatsApp connects with Embedded Signup on the accounts page instead.
 * `?only=<CHANNEL>` connects one channel; `?back=setup` returns to that setup journey step (Phase 10, Stage D).
 */

export async function GET(request: Request, ctx: RouteContext<'/api/social/[connector]/connect'>) {
  const { connector } = await ctx.params
  const params = new URL(request.url).searchParams
  const requested = params.get('only')
  const returnTo = isOAuthReturn(params.get('back')) ? 'setup' : null
  const page = returnTo ? setupReturnPath(isChannel(requested) ? requested : null) : '/dashboard/accounts'
  const back = (query: string) => NextResponse.redirect(`${siteUrl()}${page}?${query}`)
  if (!isConnectorId(connector) || connector === 'whatsapp') return NextResponse.json({ ok: false }, { status: 404 })

  const user = await getCurrentUser()
  if (!user) return NextResponse.redirect(`${siteUrl()}/login?next=${page}`)
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return NextResponse.redirect(`${siteUrl()}/onboarding`)

  const adapter = getConnector(connector)
  if (!isPublishingReady() || !adapter.isConfigured() || !adapter.getAuthorizationUrl) return back('error=not_configured')

  // Plan rules (plan data): which channels, and how many accounts may be connected.
  const [{ currentPlan }, existing] = await Promise.all([getBillingOverview(), listSocialAccounts()])
  const allowed = allowedChannels(currentPlan).filter((c) => (CONNECTOR_CHANNELS[connector] as readonly string[]).includes(c))
  if (!allowed.length) return back('error=plan_channel')
  const only = isChannel(requested) && allowed.includes(requested) ? requested : null
  const reconnecting = existing.some(
    (a) => a.status !== 'CONNECTED' && a.status !== 'DISCONNECTED' && (only ? a.channel === only : (CONNECTOR_CHANNELS[connector] as readonly string[]).includes(a.channel)),
  )
  if (!reconnecting && freeSlots(currentPlan, existing, only ?? undefined) === 0) return back('error=plan_accounts')
  // With one account allowed (in total or per channel), the owner chooses Facebook OR Instagram before the login.
  const oneAtATime = currentPlan.max_connected_accounts === 1 || limitsPerChannel(currentPlan)
  if (oneAtATime && allowed.length > 1 && !only && !reconnecting) return back('error=choose_one')

  if (!(await allowRequest('social_connect'))) return back('error=rate_limited')

  const { cookie, state, challenge, maxAge } = createOAuthState(connector, user.id, undefined, only, returnTo)
  const url = adapter.getAuthorizationUrl({ state, redirectUri: redirectUriFor(connector), codeChallenge: challenge })
  const response = NextResponse.redirect(url)
  response.cookies.set(OAUTH_COOKIE, cookie, {
    httpOnly: true,
    secure: siteUrl().startsWith('https://'),
    sameSite: 'lax',
    path: '/api/social',
    maxAge,
  })
  return response
}
