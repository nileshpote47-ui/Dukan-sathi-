import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

/**
 * "See all" fold (Phase 10, Stage F): the first few rows stay on the screen, the rest open on a tap.
 * A plain <details>, so it works without JavaScript and keyboard and screen readers know it.
 */
export function SeeAll({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <details className={cn('group/see-all', className)}>
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline active:opacity-70 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown aria-hidden className="size-4 transition group-open/see-all:rotate-180" />
      </summary>
      {children}
    </details>
  )
}
