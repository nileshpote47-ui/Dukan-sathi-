import { AlertTriangle, CheckCircle2, Circle, Clock, Hand, Loader, SkipForward, type LucideIcon } from 'lucide-react'
import { SETUP_STATUS_TONES, type SetupStatus } from '@/lib/config/setup'
import { cn } from '@/lib/utils/cn'
import { TONE_TILE } from './tone'

const ICONS: Record<SetupStatus, LucideIcon> = {
  NOT_STARTED: Circle,
  IN_PROGRESS: Loader,
  YOUR_TURN: Hand,
  BEING_CHECKED: Clock,
  DONE: CheckCircle2,
  LATER: SkipForward,
  NEEDS_ATTENTION: AlertTriangle,
}

/**
 * A setup step's status: icon + word + colour (never colour alone). The caller passes the translated word
 * (`setup.status.<STATUS>`), or a more exact one such as "Google तपासत आहे".
 */
export function StatusBadge({ status, label, className }: { status: SetupStatus; label: string; className?: string }) {
  const Icon = ICONS[status]
  return (
    <span
      data-status={status}
      className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold', TONE_TILE[SETUP_STATUS_TONES[status]], className)}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0">{label}</span>
    </span>
  )
}
