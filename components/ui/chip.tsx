import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

/**
 * Classes for a pill-shaped choice or quick action ("दिवाळी ऑफर", "रील", a filter). 44 px tall so a thumb hits it;
 * `selected` marks the current choice. Also used to style links (e.g. a filter link).
 */
export function chipVariants({ selected = false, className }: { selected?: boolean; className?: string } = {}) {
  return cn(
    'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50',
    selected ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-card text-foreground hover:border-primary',
    className,
  )
}

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** The current choice in a group; announced with aria-pressed. */
  selected?: boolean
}

export function Chip({ selected, className, type = 'button', ...props }: ChipProps) {
  return <button type={type} aria-pressed={selected} className={chipVariants({ selected, className })} {...props} />
}
