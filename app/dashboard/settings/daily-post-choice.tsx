'use client'

import { CalendarClock } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Chip } from '@/components/ui/chip'
import { FormError } from '@/components/ui/states'
import { useToast } from '@/components/ui/toast'
import { DAILY_POST_HOURS } from '@/lib/config/daily-post'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { saveDailyPostHourAction } from './daily-post-actions'

/*
 * "रोज पोस्टची आठवण" in Settings (competitor features stage 9): one tap picks the India-time hour of the daily
 * notification ("आजची पोस्ट तयार आहे" or today's idea), or turns it off. It reaches only phones where notifications
 * are on (the card above), so without one the owner is told so.
 */
export function DailyPostChoice({ hour, hasPhone }: { hour: number | null; hasPhone: boolean }) {
  const { t } = useI18n()
  const toast = useToast()
  const [current, setCurrent] = useState<number | null>(hour)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  const choose = (next: number | null) => {
    if (next === current || pending) return
    startTransition(async () => {
      setError(null)
      const result = await saveDailyPostHourAction({ hour: next })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setCurrent(next)
      if (result.message) toast.success(t(result.message))
    })
  }

  return (
    <div className="flex flex-col gap-3" data-testid="daily-post" data-hour={current ?? 'off'}>
      <p className="flex items-start gap-3">
        <CalendarClock aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
        <span>{t('daily.hint')}</span>
      </p>
      <div role="group" aria-label={t('daily.title')} className="flex flex-wrap gap-2">
        {DAILY_POST_HOURS.map((h) => (
          <Chip key={h} selected={current === h} disabled={pending} onClick={() => choose(h)}>
            {t(`daily.hour.${h}`)}
          </Chip>
        ))}
        <Chip selected={current === null} disabled={pending} onClick={() => choose(null)}>
          {t('daily.off')}
        </Chip>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {current === null ? t('daily.isOff') : t('daily.isOn', { time: t(`daily.hour.${current as (typeof DAILY_POST_HOURS)[number]}`) })}
      </p>
      {current !== null && !hasPhone && <p className="rounded-2xl bg-accent-soft px-3 py-2 text-sm font-semibold text-foreground">{t('daily.needsPhone')}</p>}
      <FormError message={error ? t(error) : null} />
    </div>
  )
}
