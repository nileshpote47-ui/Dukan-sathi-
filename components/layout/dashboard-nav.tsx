'use client'

import { Bell, LogOut } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logout } from '@/app/(auth)/actions'
import { BOTTOM_TABS, DASHBOARD_NAV, LITE_NAV, NAV_GROUPS, activeTabFor, liteTabFor, navItemFor, type NavItem } from '@/lib/config/navigation'
import type { MessageKey } from '@/lib/i18n'
import { clearDrafts } from '@/lib/drafts/store'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

/** Sidebar: the section the page belongs to (the longest matching link) is the active one. */
const isActive = (pathname: string, href: string) => navItemFor(pathname)?.href === href

function SoonBadge({ label }: { label: string }) {
  return <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-muted-foreground">{label}</span>
}

export function LogoutButton({ className }: { className?: string }) {
  const { t } = useI18n()
  return (
    // Words kept on this phone (competitor features stage 15) are removed on log out, for the next person on the phone.
    <form action={logout} onSubmit={() => clearDrafts()}>
      <button
        type="submit"
        className={cn(
          'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring',
          className,
        )}
      >
        <LogOut aria-hidden className="size-5" />
        {t('auth.logout')}
      </button>
    </form>
  )
}

export interface ShellInfo {
  businessName: string
  /** e.g. "Grocery · Shirur" */
  businessMeta: string
  /** renewals: website year / free Starter month reminders (Stage E), shown as cards on Home. */
  attention: { failedJobs: number; accountsToReconnect: number; autopilotPending: number; renewals: number }
}

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname()
  const { t } = useI18n()
  return (
    <div className="flex flex-col gap-1">
      {NAV_GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group)
        if (!groupItems.length) return null
        const headingId = `nav-group-${group}`
        return (
          <div key={group} className="flex flex-col gap-1">
            {group !== 'main' && (
              <p id={headingId} className="px-3 pt-3 pb-1 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                {t(`nav.group.${group}` as MessageKey)}
              </p>
            )}
            <ul className="flex flex-col gap-0.5" aria-labelledby={group !== 'main' ? headingId : undefined}>
              {groupItems.map((item) => {
                const active = isActive(pathname, item.href)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition focus-visible:outline-2 focus-visible:outline-ring',
                        active ? 'bg-primary gradient-primary text-primary-foreground shadow-primary' : 'text-foreground hover:bg-muted',
                      )}
                    >
                      <item.icon aria-hidden className="size-5 shrink-0" />
                      {t(item.labelKey)}
                      {item.comingSoon && <SoonBadge label={t('common.comingSoon')} />}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

/** Bell with the number of things that need the owner (failed posts, accounts to reconnect, renewals, Autopilot posts to approve). */
export function AttentionBell({ attention, className }: { attention: ShellInfo['attention']; className?: string }) {
  const { t } = useI18n()
  const count = attention.failedJobs + attention.accountsToReconnect + attention.autopilotPending + attention.renewals
  const href =
    attention.failedJobs > 0
      ? '/dashboard/publishing?tab=failed'
      : attention.accountsToReconnect > 0
        ? '/dashboard/accounts'
        : attention.renewals > 0
          ? '/dashboard'
          : '/dashboard/autopilot'
  const label = count > 0 ? t('nav.attention', { count }) : t('nav.attentionNone')
  return (
    <Link
      href={count > 0 ? href : '/dashboard/publishing'}
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
    >
      <Bell aria-hidden className="size-5" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-foreground tabular-nums ring-2 ring-card">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  )
}

function BusinessCard({ shell }: { shell: ShellInfo }) {
  return (
    <Link
      href="/dashboard/my-dukaan"
      className="flex items-center gap-3 rounded-2xl border border-border p-2.5 transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent gradient-accent font-display font-bold text-accent-ink shadow-accent">
        {Array.from(shell.businessName.trim())[0] ?? '?'}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{shell.businessName}</span>
        <span className="block truncate text-xs text-muted-foreground">{shell.businessMeta}</span>
      </span>
    </Link>
  )
}

/** Lite's three sections as a plain list (desktop sidebar). */
function LiteNavList() {
  const pathname = usePathname()
  const { t } = useI18n()
  const activeTab = liteTabFor(pathname)
  return (
    <ul className="flex flex-col gap-0.5">
      {LITE_NAV.map((item) => {
        const active = activeTab === item.href
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-12 items-center gap-3 rounded-xl px-3 text-base font-medium transition focus-visible:outline-2 focus-visible:outline-ring',
                active ? 'bg-primary gradient-primary text-primary-foreground shadow-primary' : 'text-foreground hover:bg-muted',
              )}
            >
              <item.icon aria-hidden className="size-5 shrink-0" />
              {t(item.labelKey)}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Desktop sidebar (md and up). Lite shows its three sections only. */
export function Sidebar({ shell, lite = false }: { shell: ShellInfo; lite?: boolean }) {
  const { t } = useI18n()
  return (
    <nav aria-label={t('common.menu')} className="flex h-full min-h-0 flex-col gap-4">
      <div className="min-h-0 flex-1 overflow-y-auto">{lite ? <LiteNavList /> : <NavList items={DASHBOARD_NAV} />}</div>
      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <BusinessCard shell={shell} />
        <LogoutButton />
      </div>
    </nav>
  )
}

/**
 * Phone navigation: tabs at the bottom (Home, Create, Calendar, My Dukaan; Inbox joins once it is built),
 * each an icon with its label. Every other section opens from My Dukaan; its tab stays highlighted there.
 * Lite: three tabs (माझा सेटअप, माझं दुकान, मदत).
 */
export function MobileNav({ lite = false }: { lite?: boolean }) {
  const pathname = usePathname()
  const { t } = useI18n()
  const activeTab = lite ? liteTabFor(pathname) : activeTabFor(pathname)
  const items = lite ? LITE_NAV : BOTTOM_TABS

  return (
    <nav
      aria-label={t('common.menu')}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgb(23_32_28/0.25)] backdrop-blur md:hidden"
    >
      {items.map((item) => {
        const active = activeTab === item.href
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group flex min-h-16 flex-1 flex-col items-center justify-center gap-1 px-0.5 text-[13px] leading-tight focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
              active ? 'font-semibold text-primary' : 'font-medium text-muted-foreground',
            )}
          >
            <span
              aria-hidden
              className={cn('flex h-8 w-14 items-center justify-center rounded-full transition', active ? 'bg-primary-soft' : 'group-hover:bg-muted')}
            >
              <item.icon className="size-[22px]" />
            </span>
            <span className="max-w-full truncate">{t(item.labelKey)}</span>
          </Link>
        )
      })}
    </nav>
  )
}
