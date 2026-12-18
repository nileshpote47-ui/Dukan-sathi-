import Link from 'next/link'
import { cn } from '@/lib/utils/cn'

export interface SectionTab {
  href: string
  label: string
}

/**
 * Tabs between pages that are one feature (feature cleanup stage 3, owner's choice 2026-12-17): e.g. the rate card
 * picture and the WhatsApp list, or the posts and the photos. Plain links, so every tab keeps its own page.
 */
export function SectionTabs({ tabs, current, label }: { tabs: SectionTab[]; current: string; label: string }) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <ul className="inline-flex min-w-max gap-1 rounded-2xl bg-muted p-1">
        {tabs.map((tab) => {
          const active = tab.href === current
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-ring',
                  active ? 'bg-card text-foreground shadow-card' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
