'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { updateContactAction } from '@/app/dashboard/accounts/actions'
import { ActionError } from '@/components/billing/action-error'
import { BirthdayFields } from '@/components/customers/birthday-fields'
import { GroupField } from '@/components/customers/group-field'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { LAST_VISIT_EARLIEST } from '@/lib/config/customers'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { istDateKey } from '@/lib/utils/datetime'
import { contactUpdateSchema, type ContactUpdateInput } from '@/lib/validation/publishing'

interface ContactEditProps {
  id: string
  name: string
  /** Competitor features stage 21: the customer's group (null = none). */
  group: string | null
  birthdayMonth: number | null
  birthdayDay: number | null
  /** Competitor features stage 28: the last noted visit, "YYYY-MM-DD" (null = not noted). */
  lastVisit: string | null
}

/**
 * "नाव, गट, वाढदिवस किंवा शेवटची भेट बदला" under a customer on "माझे ग्राहक" (competitor features stage 4; group: stage
 * 21; last visit: stage 28). The number and how the customer agreed never change here. The form is made only when
 * the owner opens it (a list can hold 500 customers) and closes again once saved.
 */
export function ContactEdit(props: ContactEditProps) {
  const { t } = useI18n()
  const details = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <details ref={details} className="group" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-primary hover:underline">
        {t('customers.edit.open')}
      </summary>
      {open && <EditForm {...props} onSaved={() => details.current?.removeAttribute('open')} />}
    </details>
  )
}

function EditForm({ id, name, group, birthdayMonth, birthdayDay, lastVisit, onSaved }: ContactEditProps & { onSaved: () => void }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()
  const form = useForm<ContactUpdateInput>({
    resolver: zodResolver(contactUpdateSchema),
    defaultValues: {
      id,
      name,
      group: group ?? '',
      birthdayMonth: birthdayMonth ? String(birthdayMonth) : '',
      birthdayDay: birthdayDay ? String(birthdayDay) : '',
      lastVisit: lastVisit ?? '',
    },
  })
  const errors = form.formState.errors
  const groupValue = useWatch({ control: form.control, name: 'group' }) ?? ''
  const visitValue = useWatch({ control: form.control, name: 'lastVisit' }) ?? ''
  // The form is made only after the owner opens it, so the phone's today is used (the server checks again).
  const today = istDateKey(new Date())

  const submit = form.handleSubmit((values) =>
    startTransition(async () => {
      setError(null)
      const result = await updateContactAction(values)
      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) form.setError(field as keyof ContactUpdateInput, { message })
        return setError(result.error)
      }
      toast.success(t('customers.edit.saved'))
      onSaved()
      router.refresh()
    }),
  )

  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-3 rounded-2xl bg-muted/40 p-3" noValidate>
      <FormField label={t('publishing.contacts.name')} error={errors.name?.message}>
        <Input autoComplete="off" {...form.register('name')} />
      </FormField>
      <GroupField value={groupValue} onChange={(value) => form.setValue('group', value, { shouldDirty: true })} error={errors.group?.message} />
      <BirthdayFields day={form.register('birthdayDay')} month={form.register('birthdayMonth')} error={errors.birthdayDay?.message ?? errors.birthdayMonth?.message} />
      <FormField
        label={t('customers.visit.label')}
        hint={t('customers.visit.help')}
        error={errors.lastVisit?.message}
        footer={
          visitValue ? (
            <Button type="button" variant="ghost" size="sm" className="mt-1" onClick={() => form.setValue('lastVisit', '', { shouldDirty: true })}>
              {t('customers.visit.clear')}
            </Button>
          ) : null
        }
      >
        <Input type="date" min={LAST_VISIT_EARLIEST} max={today} {...form.register('lastVisit')} />
      </FormField>
      <ActionError messageKey={error} />
      <Button type="submit" loading={pending}>
        {t('customers.edit.save')}
      </Button>
    </form>
  )
}
