'use client'

import { CalendarRange } from 'lucide-react'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { Chip } from '@/components/ui/chip'
import { FormError } from '@/components/ui/states'
import { useToast } from '@/components/ui/toast'
import { WEEK_SUMMARY_PATH } from '@/lib/config/weekly-summary'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { trySend } from '@/lib/net/online'
import { saveWeeklySummaryAction } from './weekly-summary-actions'

/*
 * "दर सोमवारी आठवड्याचा हिशोब" in Settings (competitor features stage 18): one tap turns the Monday notification with
 * last week's numbers on (the default) or off. It reaches only phones where notifications are on (the card above),
 * so without one the owner is told so. The page with the same numbers is always one tap away.
 */
export function WeeklySummaryChoice({ on, hasPhone }: { on: boolean; hasPhone: boolean }) {
  const { t } = useI18n()
  const toast = useToast()
  const [current, setCurrent] = useState(on)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  const choose = (next: boolean) => {
    if (next === current || pending) return
    startTransition(async () => {
      setError(null)
      const outcome = await trySend(() => saveWeeklySummaryAction({ on: next }))
      if (!outcome.sent) {
        setError(outcome.offline ? 'offline.notSent' : 'errors.generic')
        return
      }
      const result = outcome.value
      if (!result.ok) {
        setError(result.error)
        return
      }
      setCurrent(next)
      if (result.message) toast.success(t(result.message))
    })
  }

  return (
    <div className="flex flex-col gap-3" data-testid="weekly-summary" data-on={current ? 'on' : 'off'}>
      <p className="flex items-start gap-3">
        <CalendarRange aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
        <span>{t('week.settings.hint')}</span>
      </p>
      <div role="group" aria-label={t('week.settings.title')} className="flex flex-wrap gap-2">
        <Chip selected={current} disabled={pending} onClick={() => choose(true)}>
          {t('week.settings.on')}
        </Chip>
        <Chip selected={!current} disabled={pending} onClick={() => choose(false)}>
          {t('week.settings.off')}
        </Chip>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {t(current ? 'week.settings.isOn' : 'week.settings.isOff')}
      </p>
      {current && !hasPhone && <p className="rounded-2xl bg-accent-soft px-3 py-2 text-sm font-semibold text-foreground">{t('week.settings.needsPhone')}</p>}
      <FormError message={error ? t(error) : null} />
      <Link href={WEEK_SUMMARY_PATH} className="inline-flex min-h-11 items-center self-start font-semibold text-primary hover:underline">
        {t('week.see')}
      </Link>
    </div>
  )
}
