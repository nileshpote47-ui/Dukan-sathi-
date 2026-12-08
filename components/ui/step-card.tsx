import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { SetupStatus } from '@/lib/config/setup'
import { cn } from '@/lib/utils/cn'
import { StatusBadge } from './status-badge'

interface StepCardProps {
  icon: LucideIcon
  title: string
  /** One line: why this step helps the shop (ELI10). */
  why: string
  status: SetupStatus
  statusLabel: string
  /** The one thing to do now (a button or link); omitted when there is nothing to do. */
  action?: ReactNode
  /** Small extra line, e.g. "5 मिनिटं · फोन लागेल". */
  meta?: string
  className?: string
}

/** One step of the digital setup journey: what it is, why it helps, its true status and the one next action. */
export function StepCard({ icon: Icon, title, why, status, statusLabel, action, meta, className }: StepCardProps) {
  return (
    <article className={cn('flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-card', status === 'DONE' && 'border-success/30', className)}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-snug font-bold">{title}</h3>
          <p className="mt-0.5 text-base text-muted-foreground">{why}</p>
          {meta && <p className="mt-1 text-sm text-muted-foreground">{meta}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusBadge status={status} label={statusLabel} />
        {action}
      </div>
    </article>
  )
}
