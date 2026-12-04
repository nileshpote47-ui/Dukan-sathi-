'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { requestPasswordReset, updatePassword, type ResetFormState } from '@/app/(auth)/actions'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { ConfirmationState, FormError } from '@/components/ui/states'
import { useI18n } from '@/lib/i18n/provider'

const linkClass = 'font-medium text-primary underline-offset-4 hover:underline'

/** "Forgot password": asks for the account email and sends a reset link. */
export function ForgotPasswordForm() {
  const { t } = useI18n()
  const [state, action, pending] = useActionState<ResetFormState, FormData>(requestPasswordReset, null)

  if (state?.ok && state.data?.sent) {
    return (
      <Card>
        <ConfirmationState
          title={t('auth.checkEmailTitle')}
          body={t('auth.forgotSentBody', { email: state.data.sent })}
          action={
            <Link href="/login" className={linkClass}>
              {t('auth.backToLogin')}
            </Link>
          }
        />
      </Card>
    )
  }

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined
  const formError = state && !state.ok && !state.fieldErrors ? t(state.error) : null

  return (
    <Card>
      <h1 className="text-2xl font-bold">{t('auth.forgotTitle')}</h1>
      <p className="mt-1 text-muted-foreground">{t('auth.forgotSubtitle')}</p>
      <form action={action} className="mt-6 flex flex-col gap-4" noValidate>
        <FormField label={t('auth.email')} error={fieldErrors?.email}>
          <Input name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={state?.email} key={state?.email} />
        </FormField>
        <FormError message={formError} />
        <Button type="submit" size="lg" fullWidth loading={pending}>
          {pending ? t('auth.forgotSending') : t('auth.forgotButton')}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link href="/login" className={linkClass}>
          {t('auth.backToLogin')}
        </Link>
      </p>
    </Card>
  )
}

/** After the reset link: choose a new password. */
export function ResetPasswordForm() {
  const { t } = useI18n()
  const [state, action, pending] = useActionState<ResetFormState, FormData>(updatePassword, null)
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined
  const formError = state && !state.ok && !state.fieldErrors ? t(state.error) : null

  return (
    <Card>
      <h1 className="text-2xl font-bold">{t('auth.resetTitle')}</h1>
      <p className="mt-1 text-muted-foreground">{t('auth.resetSubtitle')}</p>
      <form action={action} className="mt-6 flex flex-col gap-4" noValidate>
        <FormField label={t('auth.newPassword')} error={fieldErrors?.password} hint={t('auth.passwordHint')}>
          <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
        </FormField>
        <FormError message={formError} />
        <Button type="submit" size="lg" fullWidth loading={pending}>
          {pending ? t('auth.resetSaving') : t('auth.resetButton')}
        </Button>
      </form>
    </Card>
  )
}
