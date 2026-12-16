'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { addLocalEventAction, removeLocalEventAction } from '@/app/dashboard/customers/jatra/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { LOCAL_EVENT_NAME_MAX } from '@/lib/config/local-events'
import { lastStartDay } from '@/lib/customers/local-events'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { istDateKey } from '@/lib/utils/datetime'
import { localEventAddSchema } from '@/lib/validation/local-events'

/*
 * Forms of "जत्रा / उत्सव ऑफर" (competitor features stage 32). Every save goes through a Server Action that checks the
 * session and validates again; the database checks the rules once more.
 */

type AddValues = z.input<typeof localEventAddSchema>

/** "जत्रा / उत्सव नोंदवा": the owner's own name for it, the first day and (if longer) the last day. */
export function LocalEventForm() {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()
  // The phone's today for the pickers; the server checks again in India time.
  const today = istDateKey(new Date())
  const latest = lastStartDay(today)
  const form = useForm<AddValues>({ resolver: zodResolver(localEventAddSchema), defaultValues: { name: '', startsOn: '', endsOn: '' } })
  const errors = form.formState.errors

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      setError(null)
      const result = await addLocalEventAction(values)
      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) form.setError(field as keyof AddValues, { message })
        return setError(result.error)
      }
      toast.success(t('jatra.add.saved'))
      form.reset({ name: '', startsOn: '', endsOn: '' })
      router.refresh()
    }),
  )

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate data-testid="jatra-add-form">
      <FormField label={t('jatra.add.name')} hint={t('jatra.add.nameHelp')} error={errors.name?.message}>
        <Input maxLength={LOCAL_EVENT_NAME_MAX} autoComplete="off" placeholder={t('jatra.add.namePlaceholder')} {...form.register('name')} />
      </FormField>
      <FormField label={t('jatra.add.start')} error={errors.startsOn?.message}>
        <Input type="date" min={today} max={latest} {...form.register('startsOn')} />
      </FormField>
      <FormField label={t('jatra.add.end')} hint={t('jatra.add.endHelp')} error={errors.endsOn?.message}>
        <Input type="date" min={today} {...form.register('endsOn')} />
      </FormField>
      <ActionError messageKey={error} />
      <Button type="submit" loading={pending}>
        {t('jatra.add.save')}
      </Button>
    </form>
  )
}

/** Removes one local event, after asking once more. */
export function LocalEventRemoveButton({ id, label }: { id: string; label: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  function remove() {
    startTransition(async () => {
      setError(null)
      const result = await removeLocalEventAction({ id })
      if (!result.ok) return setError(result.error)
      toast.success(t('jatra.removed'))
      setConfirming(false)
      router.refresh()
    })
  }

  return (
    <span className="flex flex-col items-end gap-1">
      {confirming ? (
        <span className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
            {t('crops.plan.cancel')}
          </Button>
          <Button variant="danger" size="sm" loading={pending} onClick={remove}>
            {t('crops.removeYes')}
          </Button>
        </span>
      ) : (
        <Button variant="ghost" size="sm" aria-label={label} onClick={() => setConfirming(true)}>
          <Trash2 aria-hidden className="size-4" />
          {t('crops.remove')}
        </Button>
      )}
      <ActionError messageKey={error} />
    </span>
  )
}
