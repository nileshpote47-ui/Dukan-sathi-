/*
 * Move visitors from the old Vercel address (e.g. dukan-sathi-nine.vercel.app) to the app's own domain
 * (NEXT_PUBLIC_SITE_URL) in production, so sign-in cookies and social-login callbacks always use one host.
 * Only page visits (GET/HEAD) move; API routes (payment and platform webhooks, the schedulers) keep working on
 * the old address. Preview deployments are never redirected.
 */
export function canonicalRedirect(input: {
  url: URL
  method: string
  siteUrl: string | undefined
  vercelEnv: string | undefined
}): string | null {
  const { url, method, siteUrl, vercelEnv } = input
  if (vercelEnv !== 'production' || !siteUrl) return null
  if (method !== 'GET' && method !== 'HEAD') return null
  if (url.pathname.startsWith('/api/')) return null
  let site: URL
  try {
    site = new URL(siteUrl)
  } catch {
    return null
  }
  if (site.host === url.host || !url.host.endsWith('.vercel.app')) return null
  return `${site.origin}${url.pathname}${url.search}`
}
