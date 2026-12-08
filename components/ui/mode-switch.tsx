import Link from 'next/link'
import { cn } from '@/lib/utils/cn'

export type AppMode = 'lite' | 'pro'

interface ModeSwitchProps {
  current: AppMode
  liteHref: string
  proHref: string
  liteLabel: string
  proLabel: string
  /** Accessible name of the group, e.g. "Lite किंवा Pro निवडा". */
  label: string
  className?: string
  /** On the dark (logo-green) phone header. */
  onDark?: boolean
}

/**
 * Lite | Pro switch (like Chat | Code): two links, the current one highlighted. Shown only once the owner's
 * setup is complete (Phase 10, Stage C decides when) — never as a dead control.
 */
export function ModeSwitch({ current, liteHref, proHref, liteLabel, proLabel, label, className, onDark = false }: ModeSwitchProps) {
  const items: { mode: AppMode; href: string; text: string }[] = [
    { mode: 'lite', href: liteHref, text: liteLabel },
    { mode: 'pro', href: proHref, text: proLabel },
  ]
  return (
    <nav aria-label={label} className={cn('inline-flex rounded-full p-1', onDark ? 'bg-white/10' : 'border border-border bg-card', className)}>
      {items.map((item) => {
        const active = item.mode === current
        return (
          <Link
            key={item.mode}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 min-w-16 items-center justify-center rounded-full px-4 text-sm font-semibold transition',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              active
                ? 'bg-primary gradient-primary text-primary-foreground shadow-primary'
                : onDark
                  ? 'text-brand-foreground/85 hover:text-brand-foreground'
                  : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.text}
          </Link>
        )
      })}
    </nav>
  )
}
