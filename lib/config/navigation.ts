import {
  BarChart3,
  Bot,
  CalendarDays,
  CreditCard,
  FileText,
  Gift,
  Home,
  LifeBuoy,
  Link2,
  type LucideIcon,
  MessageSquareReply,
  PlusCircle,
  Send,
  Settings,
  Sparkles,
  Store,
  UserRound,
  Users,
} from 'lucide-react'
import type { MessageKey } from '@/lib/i18n'

/**
 * Navigation (dashboard redesign, owner's request 2026-12-06). Phones show the bottom tabs
 * (Home, Create, Calendar, My Dukaan); everything else opens from My Dukaan. The desktop sidebar
 * lists the same four first, then the other sections in groups (labels: nav.group.<id>; 'main' has no heading).
 * A tab whose section is not built yet stays off the bottom bar and is listed on My Dukaan with "Coming soon"
 * (owner's decision 2026-12-11). Inbox, Nearby and Study were taken off (feature cleanup, owner's choice 2026-12-17).
 * Feature cleanup stage 3 (owner's choice 2026-12-17, started 2026-12-18): one app (no Lite | Pro), Media is a tab of
 * "माझ्या पोस्ट" and the weekly summary a tab of "माझा हिशोब" (MERGED_SECTIONS), Help is in the menu.
 */
export const NAV_GROUPS = ['main', 'create', 'reach', 'shop'] as const
export type NavGroup = (typeof NAV_GROUPS)[number]

export interface NavItem {
  group: NavGroup
  href: string
  labelKey: MessageKey
  icon: LucideIcon
  /** Sections not built yet show a Coming soon page. */
  comingSoon: boolean
  /** One of the bottom tabs on phones (shown once the section is built, see BOTTOM_TABS). */
  mobile: boolean
  /** The bottom tab that stays highlighted while this section is open on a phone. */
  tab: string
}

export const DASHBOARD_NAV: NavItem[] = [
  { group: 'main', href: '/dashboard', labelKey: 'nav.home', icon: Home, comingSoon: false, mobile: true, tab: '/dashboard' },
  { group: 'main', href: '/dashboard/create', labelKey: 'nav.create', icon: PlusCircle, comingSoon: false, mobile: true, tab: '/dashboard/create' },
  { group: 'main', href: '/dashboard/calendar', labelKey: 'nav.calendar', icon: CalendarDays, comingSoon: false, mobile: true, tab: '/dashboard/calendar' },
  { group: 'main', href: '/dashboard/my-dukaan', labelKey: 'nav.myDukaan', icon: Store, comingSoon: false, mobile: true, tab: '/dashboard/my-dukaan' },
  { group: 'create', href: '/dashboard/content', labelKey: 'nav.content', icon: FileText, comingSoon: false, mobile: false, tab: '/dashboard/create' },
  { group: 'create', href: '/dashboard/autopilot', labelKey: 'nav.autopilot', icon: Bot, comingSoon: false, mobile: false, tab: '/dashboard/create' },
  // Competitor features stage 2: ready pictures, opened from Home (owner's decision 2026-12-12).
  { group: 'create', href: '/dashboard/ready', labelKey: 'nav.ready', icon: Sparkles, comingSoon: false, mobile: false, tab: '/dashboard' },
  { group: 'reach', href: '/dashboard/publishing', labelKey: 'nav.publishing', icon: Send, comingSoon: false, mobile: false, tab: '/dashboard/calendar' },
  { group: 'reach', href: '/dashboard/accounts', labelKey: 'nav.accounts', icon: Link2, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  // Competitor features stage 3 (Lite and Pro): customers and WhatsApp offers; telling other shops about DukaanSathi.
  { group: 'reach', href: '/dashboard/customers', labelKey: 'nav.customers', icon: Users, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  // Competitor features stage 10 (Lite and Pro): a polite reply to a pasted Google review (one AI writing credit).
  { group: 'reach', href: '/dashboard/review-reply', labelKey: 'nav.reviewReply', icon: MessageSquareReply, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/analytics', labelKey: 'nav.analytics', icon: BarChart3, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/business', labelKey: 'nav.business', icon: UserRound, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/billing', labelKey: 'nav.billing', icon: CreditCard, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/refer', labelKey: 'nav.refer', icon: Gift, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/settings', labelKey: 'nav.settings', icon: Settings, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/help', labelKey: 'nav.help', icon: LifeBuoy, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
]

/**
 * Sections that are now a tab of another section (feature cleanup stage 3): their pages stay, the menu shows the
 * section they joined, which stays highlighted while they are open.
 */
export const MERGED_SECTIONS: Record<string, string> = {
  '/dashboard/media': '/dashboard/content',
  '/dashboard/week': '/dashboard/analytics',
}

const isUnder = (pathname: string, href: string) =>
  href === '/dashboard' ? pathname === '/dashboard' : pathname === href || pathname.startsWith(`${href}/`)

/** The section a path belongs to (longest matching link wins), or null. */
export function navItemFor(pathname: string): NavItem | null {
  const target = Object.entries(MERGED_SECTIONS).find(([href]) => isUnder(pathname, href))?.[1] ?? pathname
  return DASHBOARD_NAV.filter((item) => isUnder(target, item.href)).sort((a, b) => b.href.length - a.href.length)[0] ?? null
}

/** A bottom tab on phones: sections that are not built yet stay off the bar (owner's decision 2026-12-11). */
const isBottomTab = (item: NavItem) => item.mobile && !item.comingSoon

/** The tabs at the bottom of the screen on phones. */
export const BOTTOM_TABS = DASHBOARD_NAV.filter(isBottomTab)

/** Sections listed on the My Dukaan page (everything that is not a bottom tab, sections not built yet included). */
export const MORE_SECTIONS = DASHBOARD_NAV.filter((item) => !isBottomTab(item))

const MY_DUKAAN = '/dashboard/my-dukaan'

/** The bottom tab to highlight on a phone for this path; a section listed on My Dukaan highlights My Dukaan. */
export function activeTabFor(pathname: string): string | null {
  const tab = navItemFor(pathname)?.tab
  if (!tab) return null
  return BOTTOM_TABS.some((item) => item.href === tab) ? tab : MY_DUKAAN
}
