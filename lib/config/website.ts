/*
 * The one-page shop website (Phase 10, Stage D; owner's decisions 2026-12-11). Mirrors the shop_websites checks and
 * is_reserved_site_slug() (tests/unit/config-sync.test.ts).
 */

/** The two looks the owner can choose from. */
export const WEBSITE_TEMPLATES = ['classic', 'bright'] as const
export type WebsiteTemplate = (typeof WEBSITE_TEMPLATES)[number]
export const isWebsiteTemplate = (value: unknown): value is WebsiteTemplate => (WEBSITE_TEMPLATES as readonly unknown[]).includes(value)

export const WEBSITE_STATUSES = ['DRAFT', 'PUBLISHED', 'CLOSED'] as const
export type WebsiteStatus = (typeof WEBSITE_STATUSES)[number]

/** Every shop's free address: <slug>.dukaansathi.co.in (owner's decision 2026-12-11). */
export const SITE_ROOT_DOMAIN = 'dukaansathi.co.in'
export const siteAddress = (slug: string) => `${slug}.${SITE_ROOT_DOMAIN}`
export const siteUrlFor = (slug: string) => `https://${siteAddress(slug)}`

export const SITE_SLUG_MIN = 3
export const SITE_SLUG_MAX = 40

/** Names that can never be a shop's address. */
export const RESERVED_SITE_SLUGS = [
  'www', 'dashboard', 'app', 'api', 'admin', 'auth', 'login', 'signup', 'account', 'mail', 'email', 'smtp', 'imap',
  'pop', 'ftp', 'ns1', 'ns2', 'dns', 'cdn', 'static', 'assets', 'media', 'images', 'files', 'blog', 'help', 'support',
  'status', 'docs', 'dev', 'staging', 'test', 'preview', 'demo', 'shop', 'shops', 'site', 'sites', 'store', 'pay',
  'payment', 'payments', 'billing', 'dukaansathi', 'dukaan', 'dukan', 'sathi', 'official', 'secure', 'security',
] as const

/** Public bucket for the pictures of approved websites (re-encoded copies, under <owner_id>/). */
export const WEBSITE_BUCKET = 'shop-websites'
export const WEBSITE_PICTURE_MAX_BYTES = 2 * 1024 * 1024
/** Longest side of a website picture after re-encoding. */
export const WEBSITE_PICTURE_MAX_SIDE = 1200
/** How many products / services with a picture are shown on the page. */
export const WEBSITE_MAX_OFFERINGS = 12
