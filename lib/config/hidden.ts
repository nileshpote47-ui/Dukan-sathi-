import type { Channel } from '@/lib/config/publishing'

/*
 * Feature cleanup, stage 1 (owner's choices 2026-12-17, "DukaanSathi features: काय ठेवायचं"): DukaanSathi stays a
 * marketing app with simple automation for every kind of shop. Features the owner chose to hide keep their code and
 * data, but no screen links to them and their pages send the owner back. Features the owner chose to remove are off
 * every screen here; their code and tables go in the next step, after the owner's yes.
 */

/** Channels hidden from connecting and publishing (Google Business Profile and YouTube APIs are not approved). */
export const HIDDEN_CHANNELS: readonly Channel[] = ['YOUTUBE', 'GOOGLE_BUSINESS_PROFILE']

/** Pages that are hidden or removed, and where each sends the owner instead. */
export const HIDDEN_PAGES: readonly { path: string; to: string }[] = [
  { path: '/dashboard/inbox', to: '/dashboard' },
  { path: '/dashboard/nearby', to: '/dashboard/my-dukaan' },
  { path: '/dashboard/study', to: '/dashboard/my-dukaan' },
  { path: '/dashboard/customers/birthdays', to: '/dashboard/customers' },
  { path: '/dashboard/customers/comeback', to: '/dashboard/customers' },
  { path: '/dashboard/customers/file', to: '/dashboard/customers' },
  { path: '/dashboard/customers/crops', to: '/dashboard/customers' },
]

/** Where a hidden page sends the owner, or null when the page is shown. */
export function hiddenPageTarget(pathname: string): string | null {
  const page = HIDDEN_PAGES.find((p) => pathname === p.path || pathname.startsWith(`${p.path}/`))
  return page ? page.to : null
}

/** Customer groups, birthdays and last visit (hidden): their fields and chips stay off every screen. */
export const SHOW_CUSTOMER_EXTRAS: boolean = false
