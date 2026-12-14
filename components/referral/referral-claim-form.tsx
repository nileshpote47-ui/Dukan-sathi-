'use client'

import { useRouter } from 'next/navigation'
import { useId, useState, useTransition } from 'react'
import { claimReferralAction } from '@/app/dashboard/refer/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { decodeMessage } from '@/lib/validation/messages'

/** "तुम्हाला कोणी सांगितलं?" — the code of the shop that told this one (checked again on the server and in the database). */
export function ReferralClaimForm() {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const id = useId()
  const [value, setValue] = useState('')
  const [error, setError] = useState<MessageKey | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const decoded = fieldError ? decodeMessage(fieldError) : null
  return (
    <form
      className="flex flex-col gap-3"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        startTransition(async () => {
          setError(null)
          setFieldError(null)
          const result = await claimReferralAction({ code: value })
          if (!result.ok) {
            if (result.fieldErrors?.code) setFieldError(result.fieldErrors.code)
            return setError(result.fieldErrors?.code ? null : result.error)
          }
          toast.success(t(result.message ?? 'refer.claim.done'))
          router.refresh()
        })
      }}
    >
      <label htmlFor={id} className="text-sm font-semibold">
        {t('refer.claim.label')}
      </label>
      <Input
        id={id}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        autoComplete="off"
        placeholder={t('refer.claim.placeholder')}
        aria-invalid={decoded ? true : undefined}
        maxLength={12}
        className="font-mono text-lg tracking-widest uppercase"
      />
      {decoded && (
        <p role="alert" className="text-sm text-destructive">
          {t(decoded.key, decoded.values)}
        </p>
      )}
      <ActionError messageKey={error} />
      <Button type="submit" size="lg" className="w-full rounded-2xl" loading={pending}>
        {t('refer.claim.save')}
      </Button>
    </form>
  )
}
