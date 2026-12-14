'use client'

import { CopyCheck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEFAULT_CLOSE_TIME, DEFAULT_OPEN_TIME, WEEKDAYS, type Weekday } from '@/lib/config/opening-hours'
import { useI18n } from '@/lib/i18n/provider'
import type { StepLinks } from '@/lib/profile/journey'
import { cn } from '@/lib/utils/cn'
import { decodeMessage } from '@/lib/validation/messages'
import { weeklyHoursSchema, type WeeklyHours } from '@/lib/validation/profile'
import { saveHoursStep } from '@/app/profile/actions'
import { StepShell } from './step-shell'
import { useStepSave } from './use-step-save'

type Day = { open: string; close: string }

/** Step 9: each day open or closed, with opening and closing time. */
export function HoursStep({ links, initial }: { links: StepLinks; initial: WeeklyHours | null }) {
  const { t } = useI18n()
  const step = useStepSave()
  // Times are kept for a closed day too, so turning it back on restores them.
  const [times, setTimes] = useState<Record<Weekday, Day>>(() =>
    Object.fromEntries(WEEKDAYS.map((d) => [d, initial?.[d] ?? { open: DEFAULT_OPEN_TIME, close: DEFAULT_CLOSE_TIME }])) as Record<Weekday, Day>,
  )
  const [open, setOpen] = useState<Record<Weekday, boolean>>(
    () => Object.fromEntries(WEEKDAYS.map((d) => [d, initial ? initial[d] !== null : true])) as Record<Weekday, boolean>,
  )
  const [dayErrors, setDayErrors] = useState<Partial<Record<Weekday, string>>>({})
  const [copied, setCopied] = useState(false)

  const hours = (): WeeklyHours => Object.fromEntries(WEEKDAYS.map((d) => [d, open[d] ? times[d] : null])) as WeeklyHours

  const submit = () => {
    const values = hours()
    const parsed = weeklyHoursSchema.safeParse(values)
    if (!parsed.success) {
      const errors: Partial<Record<Weekday, string>> = {}
      for (const issue of parsed.error.issues) errors[issue.path[0] as Weekday] ??= issue.message
      setDayErrors(errors)
      return
    }
    setDayErrors({})
    step.save(() => saveHoursStep(values), links.nextHref)
  }

  const copyFirst = () => {
    const first = WEEKDAYS.find((d) => open[d])
    if (!first) return
    setTimes((all) => Object.fromEntries(WEEKDAYS.map((d) => [d, { ...all[first] }])) as Record<Weekday, Day>)
    setCopied(true)
  }

  const setTime = (day: Weekday, key: keyof Day, value: string) => {
    setCopied(false)
    setTimes((all) => ({ ...all, [day]: { ...all[day], [key]: value } }))
  }

  return (
    <StepShell links={links} title={t('profile.hours.title')} help={t('profile.hours.help')} onSubmit={submit} pending={step.pending} error={step.error}>
      <Button variant="secondary" onClick={copyFirst} disabled={!WEEKDAYS.some((d) => open[d])} className="self-start">
        <CopyCheck aria-hidden className="size-4" />
        {t('profile.hours.copyAll')}
      </Button>
      <p role="status" className="-mt-3 text-sm font-medium text-success">
        {copied ? t('profile.hours.copied') : ''}
      </p>
      <ul className="flex flex-col gap-2">
        {WEEKDAYS.map((day, index) => {
          const dayName = t(`calendar.weekday.${index}` as 'calendar.weekday.0')
          const error = dayErrors[day] ? decodeMessage(dayErrors[day]) : null
          return (
            <li key={day} className={cn('rounded-2xl border bg-card p-3', error ? 'border-destructive' : 'border-border')}>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex min-h-11 min-w-32 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={open[day]}
                    onChange={(e) => setOpen((all) => ({ ...all, [day]: e.target.checked }))}
                    aria-label={t('profile.hours.openOn', { day: dayName })}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className="relative h-7 w-12 shrink-0 rounded-full bg-muted-foreground/40 transition peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5"
                  />
                  <span className="font-display text-lg font-bold">{dayName}</span>
                </label>
                {open[day] ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Input
                      type="time"
                      value={times[day].open}
                      onChange={(e) => setTime(day, 'open', e.target.value)}
                      aria-label={t('profile.hours.opensAt', { day: dayName })}
                      className="min-w-0 flex-1"
                    />
                    <span aria-hidden className="text-muted-foreground">
                      –
                    </span>
                    <Input
                      type="time"
                      value={times[day].close}
                      onChange={(e) => setTime(day, 'close', e.target.value)}
                      aria-label={t('profile.hours.closesAt', { day: dayName })}
                      className="min-w-0 flex-1"
                    />
                  </div>
                ) : (
                  <span className="font-semibold text-muted-foreground">{t('profile.hours.closed')}</span>
                )}
              </div>
              {error && (
                <p role="alert" className="mt-1 text-sm font-medium text-destructive">
                  {t(error.key, error.values)}
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </StepShell>
  )
}
