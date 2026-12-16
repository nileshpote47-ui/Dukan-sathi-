'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { addCropAction, addCropStepAction, removeCropAction, removeCropStepAction, updateCropStepAction } from '@/app/dashboard/customers/crops/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input, Select } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { CROP_SOWN_EARLIEST, CROP_STEP_DAY_MAX, CROP_STEP_TEXT_MAX, type CropKind } from '@/lib/config/crops'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { istDateKey } from '@/lib/utils/datetime'
import { cropAddSchema, cropStepSchema, cropStepUpdateSchema } from '@/lib/validation/crops'

/*
 * Forms of "शेतकरी आणि पिकं" (competitor features stage 29). Every save goes through a Server Action that checks the
 * session and validates again; the database checks the limits once more.
 */

export interface CropOption {
  value: CropKind
  label: string
}

type AddValues = z.input<typeof cropAddSchema>

/** "पीक नोंदवा": one of the owner's customers, a crop from the list and the sowing or planting day (2020 – today). */
export function CropAddForm({ customers, crops, defaultContactId }: { customers: { id: string; label: string }[]; crops: CropOption[]; defaultContactId?: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()
  // The phone's today for the picker; the server checks again in India time.
  const today = istDateKey(new Date())
  const form = useForm<AddValues>({
    resolver: zodResolver(cropAddSchema),
    defaultValues: { contactId: defaultContactId ?? '', crop: '' as CropKind, sownOn: today },
  })
  const errors = form.formState.errors

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      setError(null)
      const result = await addCropAction(values)
      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) form.setError(field as keyof AddValues, { message })
        return setError(result.error)
      }
      toast.success(t('crops.add.saved'))
      form.reset({ contactId: values.contactId, crop: '' as CropKind, sownOn: values.sownOn })
      router.refresh()
    }),
  )

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate data-testid="crop-add-form">
      <FormField label={t('crops.add.customer')} error={errors.contactId?.message}>
        <Select {...form.register('contactId')}>
          <option value="">{t('crops.add.customerPick')}</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label={t('crops.add.crop')} error={errors.crop?.message}>
        <Select {...form.register('crop')}>
          <option value="">{t('crops.add.cropPick')}</option>
          {crops.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label={t('crops.add.day')} hint={t('crops.add.dayHelp')} error={errors.sownOn?.message}>
        <Input type="date" min={CROP_SOWN_EARLIEST} max={today} {...form.register('sownOn')} />
      </FormField>
      <ActionError messageKey={error} />
      <Button type="submit" loading={pending}>
        {t('crops.add.save')}
      </Button>
    </form>
  )
}

/** Removes one crop of a customer, after asking once more. */
export function CropRemoveButton({ id, label }: { id: string; label: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  function remove() {
    startTransition(async () => {
      setError(null)
      const result = await removeCropAction({ id })
      if (!result.ok) return setError(result.error)
      toast.success(t('crops.removed'))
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

type StepValues = z.input<typeof cropStepSchema>

/** "reminder जोडा": for a crop, after how many days from sowing, the owner's own line. */
export function CropStepForm({ crops }: { crops: CropOption[] }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()
  const form = useForm<StepValues>({ resolver: zodResolver(cropStepSchema), defaultValues: { crop: '' as CropKind, dayAfter: '', message: '' } })
  const errors = form.formState.errors

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      setError(null)
      const result = await addCropStepAction(values)
      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) form.setError(field as keyof StepValues, { message })
        return setError(result.error)
      }
      toast.success(t('crops.plan.saved'))
      form.reset({ crop: values.crop, dayAfter: '', message: '' })
      router.refresh()
    }),
  )

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate data-testid="crop-step-form">
      <FormField label={t('crops.add.crop')} error={errors.crop?.message}>
        <Select {...form.register('crop')}>
          <option value="">{t('crops.add.cropPick')}</option>
          {crops.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label={t('crops.plan.day')} error={errors.dayAfter?.message}>
        <Input type="number" inputMode="numeric" min={1} max={CROP_STEP_DAY_MAX} className="max-w-40" {...form.register('dayAfter')} />
      </FormField>
      <FormField label={t('crops.plan.message')} hint={t('crops.plan.messageHelp')} error={errors.message?.message}>
        <Input autoComplete="off" maxLength={CROP_STEP_TEXT_MAX} {...form.register('message')} />
      </FormField>
      <ActionError messageKey={error} />
      <Button type="submit" loading={pending}>
        {t('crops.plan.save')}
      </Button>
    </form>
  )
}

type StepUpdateValues = z.input<typeof cropStepUpdateSchema>

/** One reminder of the plan: its day and line, changed or removed in place. */
export function CropStepRow({ id, dayAfter, message, cropLabel }: { id: string; dayAfter: number; message: string; cropLabel: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()
  const form = useForm<StepUpdateValues>({ resolver: zodResolver(cropStepUpdateSchema), defaultValues: { id, dayAfter: String(dayAfter), message } })
  const errors = form.formState.errors

  const save = form.handleSubmit((values) =>
    startTransition(async () => {
      setError(null)
      const result = await updateCropStepAction(values)
      if (!result.ok) {
        for (const [field, msg] of Object.entries(result.fieldErrors ?? {})) form.setError(field as keyof StepUpdateValues, { message: msg })
        return setError(result.error)
      }
      toast.success(t('crops.plan.saved'))
      setEditing(false)
      router.refresh()
    }),
  )

  function remove() {
    startTransition(async () => {
      setError(null)
      const result = await removeCropStepAction({ id })
      if (!result.ok) return setError(result.error)
      toast.success(t('crops.plan.removed'))
      router.refresh()
    })
  }

  if (editing) {
    return (
      <li className="py-3">
        <form onSubmit={save} className="flex flex-col gap-3 rounded-2xl bg-muted/40 p-3" noValidate>
          <FormField label={t('crops.plan.day')} error={errors.dayAfter?.message}>
            <Input type="number" inputMode="numeric" min={1} max={CROP_STEP_DAY_MAX} className="max-w-40" {...form.register('dayAfter')} />
          </FormField>
          <FormField label={t('crops.plan.message')} error={errors.message?.message}>
            <Input autoComplete="off" maxLength={CROP_STEP_TEXT_MAX} {...form.register('message')} />
          </FormField>
          <ActionError messageKey={error} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={pending}>
              {t('crops.plan.save')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              {t('crops.plan.cancel')}
            </Button>
          </div>
        </form>
      </li>
    )
  }

  return (
    <li className="flex flex-col gap-2 py-3" data-testid="crop-step">
      <p className="text-sm font-semibold text-primary">{t('crops.plan.dayRow', { day: dayAfter })}</p>
      <p className="break-words">{message}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" aria-label={t('crops.plan.editLabel', { day: dayAfter, crop: cropLabel })} onClick={() => setEditing(true)}>
          {t('crops.plan.edit')}
        </Button>
        {confirming ? (
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              {t('crops.plan.cancel')}
            </Button>
            <Button variant="danger" size="sm" loading={pending} onClick={remove}>
              {t('crops.plan.removeYes')}
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="sm" aria-label={t('crops.plan.removeLabel', { day: dayAfter, crop: cropLabel })} onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden className="size-4" />
            {t('crops.plan.remove')}
          </Button>
        )}
      </div>
      <ActionError messageKey={error} />
    </li>
  )
}
