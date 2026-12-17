const APP_NAME = 'Dukaan Sathi'

/** The operator's legal name, or '' when it is unset or just the app's own name (shown once already). */
export function operatorName(value: string | undefined): string {
  const name = value?.trim() ?? ''
  return name.toLowerCase() === APP_NAME.toLowerCase() ? '' : name
}

export const siteConfig = {
  name: APP_NAME,
  /** Shown in browser tabs and link previews. */
  description: 'Your daily marketing assistant for your business.',
  /** Business-facing times (greetings, dates) use Indian Standard Time, not server time. */
  timeZone: 'Asia/Kolkata',
  /** Support / data-request email shown on the Privacy and Terms pages (SUPPORT_EMAIL, read on the server). */
  supportEmail: process.env.SUPPORT_EMAIL?.trim() ?? '',
  /** Support phone and the operator's legal name and address on the Contact page (SUPPORT_PHONE, BUSINESS_LEGAL_NAME, BUSINESS_ADDRESS; not secret). */
  supportPhone: process.env.SUPPORT_PHONE?.trim() ?? '',
  legalName: operatorName(process.env.BUSINESS_LEGAL_NAME),
  businessAddress: process.env.BUSINESS_ADDRESS?.trim() ?? '',
  /** Date (YYYY-MM-DD, shown in the reader's language) the Privacy Policy was last changed. */
  legalUpdated: '2026-12-16',
  /** Date the Terms, Refund, Delivery, Contact and About pages were last changed. */
  policiesUpdated: '2026-12-16',
  /** Date the "Our promise" page (competitor features stage 27) was last changed. */
  promiseUpdated: '2026-12-15',
} as const

/**
 * The owner's logo colours (docs/brand): deep green and saffron. Used where a colour must be a literal
 * (web app manifest, browser bar, payment window); the page itself uses the tokens in app/globals.css.
 */
export const BRAND_COLORS = {
  green: '#023f2e',
  saffron: '#fe9f07',
} as const

/** Public policy pages, linked from the footer of every public page (the payment provider checks for them). */
export const LEGAL_LINKS = [
  { key: 'about', href: '/about', label: 'About us' },
  { key: 'pricing', href: '/pricing', label: 'Pricing' },
  { key: 'contact', href: '/contact', label: 'Contact us' },
  { key: 'terms', href: '/terms', label: 'Terms' },
  { key: 'privacy', href: '/privacy', label: 'Privacy Policy' },
  { key: 'refund', href: '/refund-policy', label: 'Cancellation & Refund Policy' },
  { key: 'shipping', href: '/shipping-policy', label: 'Shipping & Delivery Policy' },
  // Competitor features stage 27 (owner's report 2026-12-15, feature 33): customers stay the shop's, no commission.
  { key: 'promise', href: '/promise', label: 'Our promise' },
] as const

/** Routes that do not require a signed-in user. Everything else does. */
export const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/auth/confirm',
  '/auth/error',
  '/pricing',
  '/privacy',
  '/terms',
  '/about',
  '/contact',
  '/refund-policy',
  '/shipping-policy',
  '/promise',
  // Shop websites (Phase 10, Stage D): only the owner-approved snapshot of a published site.
  '/site',
  // Website visits (competitor features stage 16): "someone opened this page" from the shop's own address (no session).
  '/api/site-visit',
  // Synqora's study answer (competitor features stage 19): no session; verified by the shared-secret signature.
  '/api/synqora/callback',
  // A shop's shared link (competitor features stage 3): keeps the code, then opens sign-up.
  '/r',
  // A shop's join page behind its "join for offers" QR (competitor features stage 33): customers add their own number.
  '/j',
  // Health check for uptime monitoring (no user data).
  '/api/health',
  // Search engine files.
  '/robots.txt',
  '/sitemap.xml',
  // Payment provider webhooks: called by the provider (no session); verified by signature.
  '/api/billing/webhooks',
  // Publishing scheduler (pg_cron, server secret) and Meta webhooks (app-secret signature).
  '/api/publishing/run',
  // Weekly Autopilot generator (pg_cron, server secret).
  '/api/autopilot/run',
  // Reminder emails and phone notifications (competitor features stage 7): the daily run (pg_cron, server secret),
  // one-click unsubscribe and the "stop reminder emails" page (both need the server-signed link from the email),
  // and the service worker that shows the notifications.
  '/api/reminders/run',
  // The hourly daily post reminder (competitor features stage 9; pg_cron, server secret).
  '/api/reminders/daily-post',
  // The Monday weekly summary (competitor features stage 18; pg_cron, server secret).
  '/api/reminders/weekly-summary',
  '/api/reminders/unsubscribe',
  '/reminders/stop',
  '/sw.js',
  '/api/webhooks',
] as const

/** Signed-in users visiting these are sent to the dashboard. */
export const AUTH_ROUTES = ['/login', '/signup', '/forgot-password'] as const

/** The app's public origin (no trailing slash), for canonical URLs, robots and the sitemap. */
export function publicSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  return 'http://localhost:3000'
}

/** Public pages listed in the sitemap. Dashboard, onboarding, admin and API routes are not indexed. */
export const SITEMAP_ROUTES = ['/', '/pricing', '/signup', '/login', '/privacy', '/terms', '/about', '/contact', '/refund-policy', '/shipping-policy', '/promise'] as const
