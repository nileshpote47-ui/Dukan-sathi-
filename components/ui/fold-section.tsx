import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

/**
 * A folded section (Phase 10, Stage F): its heading is a big tappable row; the details open under it.
 * A plain <details>, so it works without JavaScript and keyboard and screen readers know it.
 */
export function FoldSection({
  id,
  title,
  hint,
  icon,
  open,
  children,
  className,
}: {
  id: string
  title: string
  /** One short line under the heading, shown while folded too. */
  hint?: string
  icon?: ReactNode
  open?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <details open={open} className={cn('group/fold rounded-3xl border border-border bg-card shadow-card', className)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-3xl px-4 py-2 transition-colors active:bg-muted/70 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        {icon && <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">{icon}</span>}
        <span className="min-w-0 flex-1">
          <h2 id={id} className="text-lg font-semibold">
            {title}
          </h2>
          {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
        </span>
        <ChevronDown aria-hidden className="size-5 shrink-0 transition group-open/fold:rotate-180" />
      </summary>
      <div className="border-t border-border p-4">{children}</div>
    </details>
  )
}
