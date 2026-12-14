'use client'

import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

/**
 * A card that opens with one tap (native `<details>`: works without JavaScript and with a screen reader). Used for the
 * less-used parts of a screen, so the main button stays near the top (owner's request 2026-12-13: "screens सोपे").
 * The content stays in the page while folded, so its own effects (e.g. waiting for an AI video) keep running.
 * Only the owner closes it: when `defaultOpen` turns true after a refresh it opens, but it never closes by itself.
 */
export function FoldCard({
  title,
  status,
  icon,
  defaultOpen = false,
  lazy = false,
  className,
  children,
  testId,
}: {
  title: ReactNode
  /** One short line under the title: what is inside, or what is already done. */
  status?: ReactNode
  icon?: ReactNode
  defaultOpen?: boolean
  /** Draw the content only once the fold is first opened (for heavy content such as many small previews). */
  lazy?: boolean
  className?: string
  children: ReactNode
  testId?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [seen, setSeen] = useState(defaultOpen)
  const [lastDefault, setLastDefault] = useState(defaultOpen)
  if (defaultOpen !== lastDefault) {
    setLastDefault(defaultOpen)
    if (defaultOpen) {
      setOpen(true)
      setSeen(true)
    }
  }
  return (
    <details open={open} onToggle={(e) => {
        const now = e.currentTarget.open
        setOpen(now)
        if (now) setSeen(true)
      }} data-testid={testId} className={cn('group/fold rounded-2xl border border-border bg-card shadow-card', className)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        {icon && <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          {status && <span className="mt-0.5 block text-sm text-muted-foreground">{status}</span>}
        </span>
        <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition group-open/fold:rotate-180" />
      </summary>
      <div className="border-t border-border p-4">{!lazy || seen ? children : null}</div>
    </details>
  )
}
