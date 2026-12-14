import {
  BarChart3,
  Bot,
  CalendarDays,
  CalendarRange,
  CreditCard,
  FileText,
  Gift,
  Home,
  Images,
  Inbox,
  LifeBuoy,
  Link2,
  ListChecks,
  type LucideIcon,
  MapPin,
  MessageSquareReply,
  PlusCircle,
  Send,
  Settings,
  Sparkles,
  Store,
  Telescope,
  UserRound,
  Users,
} from 'lucide-react'
import type { MessageKey } from '@/lib/i18n'

/**
 * Navigation (dashboard redesign, owner's request 2026-12-06). Phones show the bottom tabs
 * (Home, Create, Calendar, Inbox, My Dukaan); everything else opens from My Dukaan. The desktop sidebar
 * lists the same five first, then the other sections in groups (labels: nav.group.<id>; 'main' has no heading).
 * A tab whose section is not built yet stays off the bottom bar and is listed on My Dukaan with "Coming soon"
 * (owner's decision 2026-12-11): today that is Inbox, so phones show four tabs until it is built.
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
  { group: 'main', href: '/dashboard/inbox', labelKey: 'nav.inbox', icon: Inbox, comingSoon: true, mobile: true, tab: '/dashboard/inbox' },
  { group: 'main', href: '/dashboard/my-dukaan', labelKey: 'nav.myDukaan', icon: Store, comingSoon: false, mobile: true, tab: '/dashboard/my-dukaan' },
  { group: 'create', href: '/dashboard/content', labelKey: 'nav.content', icon: FileText, comingSoon: false, mobile: false, tab: '/dashboard/create' },
  { group: 'create', href: '/dashboard/media', labelKey: 'nav.media', icon: Images, comingSoon: false, mobile: false, tab: '/dashboard/create' },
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
  // Competitor features stage 8 (Lite and Pro): the shop's Google stars and reviews next to nearby shops, once a month.
  { group: 'shop', href: '/dashboard/nearby', labelKey: 'nav.nearby', icon: MapPin, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  // Competitor features stage 18 (Lite and Pro): last week's numbers, also sent every Monday as a phone notification.
  { group: 'shop', href: '/dashboard/week', labelKey: 'nav.week', icon: CalendarRange, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  // Competitor features stage 19 (Lite and Pro): Synqora's study of the shop's local market ("लवकरच" until Synqora is live).
  { group: 'shop', href: '/dashboard/study', labelKey: 'nav.study', icon: Telescope, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/business', labelKey: 'nav.business', icon: UserRound, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/billing', labelKey: 'nav.billing', icon: CreditCard, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/refer', labelKey: 'nav.refer', icon: Gift, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
  { group: 'shop', href: '/dashboard/settings', labelKey: 'nav.settings', icon: Settings, comingSoon: false, mobile: false, tab: '/dashboard/my-dukaan' },
]

const isUnder = (pathname: string, href: string) =>
  href === '/dashboard' ? pathname === '/dashboard' : pathname === href || pathname.startsWith(`${href}/`)

/** The section a path belongs to (longest matching link wins), or null. */
export function navItemFor(pathname: string): NavItem | null {
  return DASHBOARD_NAV.filter((item) => isUnder(pathname, item.href)).sort((a, b) => b.href.length - a.href.length)[0] ?? null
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

/**
 * Lite navigation (Phase 10, Stage C; owner's choice 2026-12-08): three tabs — माझा सेटअप, माझं दुकान, मदत.
 * Everything else is in Pro; a Pro page opened in Lite shows the "हे Pro मध्ये आहे" screen.
 */
export interface LiteNavItem {
  href: string
  labelKey: MessageKey
  icon: LucideIcon
}

export const LITE_NAV: LiteNavItem[] = [
  { href: '/dashboard', labelKey: 'nav.lite.setup', icon: ListChecks },
  { href: '/dashboard/my-dukaan', labelKey: 'nav.lite.shop', icon: Store },
  { href: '/dashboard/help', labelKey: 'nav.lite.help', icon: LifeBuoy },
]

/**
 * The Lite tab to highlight: shop details, settings, customers, "सांगा" (stage 3), the nearby comparison (stage 8) and
 * the review reply (stage 10), the weekly summary (stage 18) and the Synqora study (stage 19) belong to माझं दुकान.
 */
export function liteTabFor(pathname: string): string | null {
  if (['/dashboard/setup', '/dashboard/ready'].some((href) => pathname === href || pathname.startsWith(`${href}/`)) || pathname === '/dashboard')
    return '/dashboard'
  if (pathname.startsWith('/dashboard/help')) return '/dashboard/help'
  if (['/dashboard/my-dukaan', '/dashboard/business', '/dashboard/settings', '/dashboard/customers', '/dashboard/refer', '/dashboard/nearby', '/dashboard/review-reply', '/dashboard/week', '/dashboard/study'].some((href) => pathname === href || pathname.startsWith(`${href}/`)))
    return '/dashboard/my-dukaan'
  return null
}
