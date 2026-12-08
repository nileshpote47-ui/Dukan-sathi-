'use client'

import { usePathname } from 'next/navigation'
import type { AppMode } from '@/lib/config/modes'
import { cn } from '@/lib/utils/cn'

interface ModeSwitchProps {
  current: AppMode
  /** Server action that stores the choice (app/dashboard/mode-actions.ts). */
  action: (formData: FormData) => Promise<void>
  liteLabel: string
  proLabel: string
  /** Accessible name of the group, e.g. "Lite किंवा Pro निवडा". */
  label: string
  /** Page to open after switching; defaults to the current page. */
  next?: string
  className?: string
  /** On the dark (logo-green) phone header. */
  onDark?: boolean
}

/**
 * Lite | Pro switch (like Chat | Code): one tap, nothing is lost. Shown only to owners the server offers
 * the switch to — never as a dead control. The current mode is pressed; the other one submits.
 */
export function ModeSwitch({ current, action, liteLabel, proLabel, label, next, className, onDark = false }: ModeSwitchProps) {
  const pathname = usePathname()
  const items: { mode: AppMode; text: string }[] = [
    { mode: 'LITE', text: liteLabel },
    { mode: 'PRO', text: proLabel },
  ]
  return (
    <form action={action} role="group" aria-label={label} className={cn('inline-flex rounded-full p-1', onDark ? 'bg-white/10' : 'border border-border bg-card', className)}>
      <input type="hidden" name="next" value={next ?? pathname} />
      {items.map((item) => {
        const active = item.mode === current
        return (
          <button
            key={item.mode}
            type={active ? 'button' : 'submit'}
            name="mode"
            value={item.mode}
            aria-pressed={active}
            className={cn(
              'inline-flex min-h-11 min-w-14 items-center justify-center rounded-full px-3.5 text-sm font-semibold transition',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              active
                ? 'bg-primary gradient-primary text-primary-foreground shadow-primary'
                : onDark
                  ? 'text-brand-foreground/85 hover:text-brand-foreground'
                  : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.text}
          </button>
        )
      })}
    </form>
  )
}
