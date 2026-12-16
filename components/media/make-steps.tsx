import { Check } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

/**
 * The few steps of making a reel or a carousel ("सीन → व्हिडिओ → लोकांना दाखवा"), with the current one marked, so the
 * owner always knows what comes next (competitor features stage 34, owner's request 2026-12-16: "ekdam sopa").
 * Plain markup with the words passed in: used on server pages and inside client editors.
 */
export function MakeSteps({ steps, current, label, doneLabel, className }: { steps: string[]; current: number; label: string; doneLabel: string; className?: string }) {
  return (
    <ol aria-label={label} data-testid="make-steps" className={cn('flex items-start gap-1', className)}>
      {steps.map((step, i) => {
        const done = i < current
        const now = i === current
        return (
          <li key={step} aria-current={now ? 'step' : undefined} className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
            <span className="flex w-full items-center">
              <span aria-hidden className={cn('h-0.5 flex-1 rounded-full', i === 0 ? 'bg-transparent' : done || now ? 'bg-primary' : 'bg-border')} />
              <span
                aria-hidden
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                  done ? 'bg-primary text-primary-foreground' : now ? 'bg-accent text-accent-ink ring-4 ring-accent/25 gradient-accent' : 'bg-muted text-muted-foreground',
                )}
              >
                {done ? <Check className="size-4" /> : i + 1}
              </span>
              <span aria-hidden className={cn('h-0.5 flex-1 rounded-full', i === steps.length - 1 ? 'bg-transparent' : done ? 'bg-primary' : 'bg-border')} />
            </span>
            <span className={cn('text-xs leading-tight break-words', now ? 'font-bold text-foreground' : 'text-muted-foreground')}>
              {step}
              {done && <span className="sr-only"> {doneLabel}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
