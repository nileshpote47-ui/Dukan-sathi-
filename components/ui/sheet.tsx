'use client'

import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  closeLabel: string
  children?: ReactNode
  /** Sticky bottom area (main buttons), always in reach of the thumb. */
  footer?: ReactNode
  className?: string
}

/**
 * Bottom sheet on phones (a centred panel on wider screens), built on the native <dialog> element:
 * focus is trapped, Escape and a tap on the backdrop close it, and focus returns to the opener.
 */
export function Sheet({ open, onClose, title, description, closeLabel, children, footer, className }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose() // tap on the backdrop
      }}
      className={cn(
        'fixed inset-x-0 bottom-0 mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/50 open:flex',
        'sm:inset-auto sm:m-auto sm:max-h-[88dvh] sm:max-w-lg sm:rounded-3xl',
        className,
      )}
    >
      <div className="flex shrink-0 flex-col items-center px-5 pt-2">
        <span aria-hidden className="h-1.5 w-12 rounded-full bg-border sm:hidden" />
      </div>
      <div className="flex shrink-0 items-start justify-between gap-4 px-5 pt-3 pb-2">
        <div className="min-w-0">
          <h2 id={titleId} className="font-display text-xl font-bold">
            {title}
          </h2>
          {description && (
            <p id={descId} className="mt-0.5 truncate text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-m-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          aria-label={closeLabel}
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
      {footer && <div className="shrink-0 border-t border-border bg-card px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
    </dialog>
  )
}
