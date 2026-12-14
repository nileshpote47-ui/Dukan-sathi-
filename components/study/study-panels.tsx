'use client'

import { Send, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useState, useTransition } from 'react'
import { forgetStudyAction, startStudyAction } from '@/app/dashboard/study/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { SALES_MODES, type SalesMode } from '@/lib/config/synqora'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { trySend } from '@/lib/net/online'
import { cn } from '@/lib/utils/cn'
import { formatLongDate, intlLocale } from '@/lib/utils/datetime'

/*
 * "Synqora अभ्यास" (competitor features stage 19): the consent screen and removing a study. What is sent is shown
 * exactly (the rows come from the server, built from the owner's own saved details); only how the shop sells and the
 * consent tick are chosen here.
 */

export interface ConsentRow {
  labelKey: MessageKey
  value: string
}

const SALES_LABELS: Record<SalesMode, MessageKey> = {
  offline: 'study.sales.offline',
  online: 'study.sales.online',
  both: 'study.sales.both',
}

export function StudyConsent({ rows }: { rows: ConsentRow[] }) {
  const { t, locale } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const tickId = useId()
  const [salesMode, setSalesMode] = useState<SalesMode>('offline')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [extra, setExtra] = useState<string | null>(null)
  const [sending, startSending] = useTransition()

  const start = () => {
    setError(null)
    setExtra(null)
    if (!consent) {
      setError('study.consent.required')
      return
    }
    startSending(async () => {
      const outcome = await trySend(() => startStudyAction({ salesMode, consent: true }))
      if (!outcome.sent) {
        setError(outcome.offline ? 'offline.notSent' : 'errors.generic')
        return
      }
      const result = outcome.value
      if (!result.ok) {
        setError(result.error)
        if ('nextAt' in result && result.nextAt) setExtra(t('study.month.next', { date: formatLongDate(result.nextAt, intlLocale(locale)) }))
        if ('missing' in result && result.missing?.length) router.refresh()
        return
      }
      toast.success(t(result.message ?? 'study.started'))
      router.refresh()
    })
  }

  return (
    <section aria-labelledby="study-consent" data-testid="study-consent" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <h2 id="study-consent" className="font-display text-lg font-bold">
        {t('study.consent.title')}
      </h2>
      <dl className="flex flex-col gap-2 text-sm">
        {rows.map((row) => (
          <div key={row.labelKey} className="flex flex-col gap-0.5 rounded-xl bg-muted/60 px-3 py-2">
            <dt className="text-muted-foreground">{t(row.labelKey)}</dt>
            <dd className={cn('font-medium break-words', !row.value && 'text-muted-foreground')}>{row.value || t('study.field.empty')}</dd>
          </div>
        ))}
      </dl>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">{t('study.field.salesMode')}</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup">
          {SALES_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={salesMode === mode}
              data-testid={`study-sales-${mode}`}
              onClick={() => setSalesMode(mode)}
              className={cn(
                'min-h-11 rounded-xl border px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring',
                salesMode === mode ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted',
              )}
            >
              {t(SALES_LABELS[mode])}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="rounded-xl bg-accent-soft p-3 text-sm font-medium" data-testid="study-never-sent">
        {t('study.consent.never')}
      </p>
      <div className="flex items-start gap-3">
        <input
          id={tickId}
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
        />
        <label htmlFor={tickId} className="text-sm">
          {t('study.consent.tick')}
        </label>
      </div>
      <p className="text-xs text-muted-foreground">{t('study.limit')}</p>
      <ActionError messageKey={error} />
      {extra && <p className="text-sm font-medium">{extra}</p>}
      <Button type="button" size="xl" className="w-full rounded-2xl" onClick={start} disabled={sending} data-testid="study-start">
        <Send aria-hidden className="size-5" />
        {t('study.start')}
      </Button>
    </section>
  )
}

export function ForgetStudy({ id }: { id: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [removing, startRemoving] = useTransition()

  const remove = () => {
    setError(null)
    startRemoving(async () => {
      const outcome = await trySend(() => forgetStudyAction({ id }))
      if (!outcome.sent) {
        setError(outcome.offline ? 'offline.notSent' : 'errors.generic')
        return
      }
      if (!outcome.value.ok) {
        setError(outcome.value.error)
        return
      }
      toast.success(t(outcome.value.message ?? 'study.forgotten'))
      setAsking(false)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-2" data-testid="study-forget">
      {asking ? (
        <div role="alertdialog" aria-label={t('study.forget')} className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-destructive-soft p-3">
          <p className="text-sm font-medium">{t('study.forget.confirm')}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="danger" onClick={remove} disabled={removing}>
              {t('study.forget.yes')}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setAsking(false)} disabled={removing}>
              {t('common.cancel')}
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="ghost" className="self-start text-destructive" onClick={() => setAsking(true)}>
          <Trash2 aria-hidden className="size-4" />
          {t('study.forget')}
        </Button>
      )}
      <ActionError messageKey={error} />
    </div>
  )
}
