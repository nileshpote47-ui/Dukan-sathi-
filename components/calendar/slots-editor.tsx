'use client'

import { Clock, Plus, Sparkles, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useState, useTransition } from 'react'
import { addPostingSlotAction, addSuggestedSlotsAction, removePostingSlotAction } from '@/app/dashboard/calendar/actions'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { MAX_POSTING_SLOTS, SUGGESTED_SLOTS, formatSlotTime, type PostingSlot } from '@/lib/calendar/slots'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import type { ActionResult } from '@/lib/validation/result'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

/**
 * Weekly posting times ("every Monday 7 PM"): add, remove, or start from suggested evening times.
 * They only mark times in the calendar and feed "Next free slot"; nothing is posted by itself.
 */
export function SlotsEditor({ slots, locale }: { slots: PostingSlot[]; locale: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [weekday, setWeekday] = useState('1')
  const [time, setTime] = useState('19:00')
  const [pending, startTransition] = useTransition()
  const fieldId = useId()
  const day = (w: number) => t(`calendar.weekday.${w - 1}` as MessageKey)
  const full = slots.length >= MAX_POSTING_SLOTS

  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await action().catch((): ActionResult => ({ ok: false, error: 'errors.saveFailed' }))
      if (result.ok) {
        if (result.message) toast.success(t(result.message))
        router.refresh()
      } else toast.error(t(result.error))
    })

  return (
    <div className="flex flex-col gap-4">
      {slots.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-primary-soft p-4">
          <p className="text-sm">{t('slots.empty')}</p>
          <p className="text-sm font-medium">
            {t('slots.suggested', { times: SUGGESTED_SLOTS.map((s) => `${day(s.weekday)} ${formatSlotTime(s.time, locale)}`).join(', ') })}
          </p>
          <Button type="button" onClick={() => run(() => addSuggestedSlotsAction())} loading={pending}>
            <Sparkles aria-hidden className="size-4" />
            {t('slots.useSuggested')}
          </Button>
        </div>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label={t('slots.title')}>
          {slots.map((slot) => (
            <li key={slot.id} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-primary/40 bg-primary-soft py-1 pr-1 pl-3 text-sm font-medium">
              <Clock aria-hidden className="size-4 text-primary" />
              <span>
                {day(slot.weekday)} {formatSlotTime(slot.time, locale)}
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => removePostingSlotAction({ id: slot.id }))}
                aria-label={t('slots.remove', { slot: `${day(slot.weekday)} ${formatSlotTime(slot.time, locale)}` })}
                className="inline-flex size-9 items-center justify-center rounded-full hover:bg-card focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          run(() => addPostingSlotAction({ weekday: Number(weekday), time }))
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor={`${fieldId}-day`} className="text-sm font-medium">
            {t('slots.day')}
          </label>
          <Select id={`${fieldId}-day`} value={weekday} onChange={(e) => setWeekday(e.target.value)} className="min-w-28">
            {WEEKDAYS.map((w) => (
              <option key={w} value={w}>
                {day(w)}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${fieldId}-time`} className="text-sm font-medium">
            {t('slots.time')}
          </label>
          <Input id={`${fieldId}-time`} type="time" step={60} required value={time} onChange={(e) => setTime(e.target.value)} className="min-w-32" />
        </div>
        <Button type="submit" variant="secondary" loading={pending} disabled={full}>
          <Plus aria-hidden className="size-4" />
          {t('slots.add')}
        </Button>
      </form>
      {full && <p className="text-sm text-muted-foreground">{t('slots.error.limit')}</p>}
    </div>
  )
}
