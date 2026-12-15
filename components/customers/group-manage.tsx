'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { removeGroupAction, renameGroupAction } from '@/app/dashboard/accounts/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { CUSTOMER_GROUP_MAX, CUSTOMERS_PATH } from '@/lib/config/customers'
import { cleanGroupName, groupQuery } from '@/lib/customers/groups'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { groupRenameSchema, type GroupRenameInput } from '@/lib/validation/publishing'

/**
 * "“{group}” गट बदला किंवा काढा" (competitor features stage 21), under the chips on "माझे ग्राहक" while one group is
 * shown. A new name moves every customer of the group (a name the shop already has joins the two groups); removing
 * the group keeps its customers in the list without a group. Removing asks once more first.
 */
export function GroupManage({ name }: { name: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [error, setError] = useState<MessageKey | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()
  const form = useForm<GroupRenameInput>({ resolver: zodResolver(groupRenameSchema), defaultValues: { from: name, to: name } })
  const errors = form.formState.errors

  const rename = form.handleSubmit((values) =>
    startTransition(async () => {
      setError(null)
      const result = await renameGroupAction(values)
      if (!result.ok) {
        if (result.fieldErrors?.to) form.setError('to', { message: result.fieldErrors.to })
        return setError(result.error)
      }
      toast.success(t('customers.group.renamed'))
      router.replace(`${CUSTOMERS_PATH}${groupQuery({ kind: 'group', name: cleanGroupName(values.to) })}`, { scroll: false })
    }),
  )

  function remove() {
    startTransition(async () => {
      setError(null)
      const result = await removeGroupAction({ name })
      if (!result.ok) return setError(result.error)
      toast.success(t('customers.group.removed'))
      router.replace(CUSTOMERS_PATH, { scroll: false })
    })
  }

  return (
    <details className="group rounded-2xl border border-border bg-card p-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-primary">
        {t('customers.group.manage', { name })}
      </summary>
      <div className="mt-2 flex flex-col gap-4">
        <form onSubmit={rename} className="flex flex-col gap-3" noValidate>
          <FormField label={t('customers.group.renameLabel')} hint={t('customers.group.renameHelp')} error={errors.to?.message}>
            <Input autoComplete="off" maxLength={CUSTOMER_GROUP_MAX} {...form.register('to')} />
          </FormField>
          <Button type="submit" variant="secondary" loading={pending}>
            {t('customers.group.renameSave')}
          </Button>
        </form>
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <p className="text-sm text-muted-foreground">{t('customers.group.removeHelp')}</p>
          {confirming ? (
            <Button variant="danger" loading={pending} onClick={remove}>
              {t('customers.group.removeYes')}
            </Button>
          ) : (
            <Button variant="ghost" className="self-start" onClick={() => setConfirming(true)}>
              {t('customers.group.remove')}
            </Button>
          )}
        </div>
        <ActionError messageKey={error} />
      </div>
    </details>
  )
}
