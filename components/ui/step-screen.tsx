import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'
import { Progress } from './progress'

interface StepHeaderProps {
  current: number
  total: number
  /** Translated "पायरी {current} / {total}". */
  stepLabel: string
  title: string
  /** At most one helping line. */
  help?: string
  /** Heading id, so the step's form or section can use aria-labelledby. */
  titleId?: string
  className?: string
}

/** "पायरी 3 / 7" with a progress bar that follows the step position (not a guess), the question and one helping line. */
export function StepHeader({ current, total, stepLabel, title, help, titleId, className }: StepHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <p className="text-sm font-semibold text-muted-foreground">{stepLabel}</p>
      <Progress value={(current / Math.max(total, 1)) * 100} label={stepLabel} />
      <h1 id={titleId} className="mt-2 font-display text-2xl leading-snug font-bold">
        {title}
      </h1>
      {help && <p className="text-base text-muted-foreground">{help}</p>}
    </div>
  )
}

/**
 * The big action area of a step or task screen, kept within thumb reach at the bottom of the screen.
 * `aboveNav` lifts it over the phone's bottom tab bar (dashboard pages); without it, it sits at the very bottom.
 * Put the one primary action last (it is nearest the thumb); a Back or secondary action goes before it.
 */
export function BottomActionBar({ children, aboveNav = false, className }: { children: ReactNode; aboveNav?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        'sticky z-20 -mx-4 mt-6 flex flex-col gap-3 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur',
        aboveNav ? 'bottom-[calc(4rem+env(safe-area-inset-bottom))] pb-3 md:bottom-0' : 'bottom-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
        className,
      )}
    >
      {children}
    </div>
  )
}
