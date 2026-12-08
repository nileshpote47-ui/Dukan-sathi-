'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { requestPasswordReset, updatePassword, type ResetFormState } from '@/app/(auth)/actions'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { ConfirmationState, FormError } from '@/components/ui/states'
import { useI18n } from '@/lib/i18n/provider'

const linkClass = 'font-medium text-primary underline-offset-4 hover:underline'

/** Supabase lets one email ask for a new link once a minute. */
const RESEND_AFTER_SECONDS = 60

/** "Send the link again", available after a minute (the email can be slow or land in Spam). */
function ResendLink({ email, action, pending }: { email: string; action: (formData: FormData) => void; pending: boolean }) {
  const { t } = useI18n()
  const [left, setLeft] = useState(RESEND_AFTER_SECONDS)
  useEffect(() => {
    if (left <= 0) return
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [left])
  return (
    <form action={action} aria-live="off">
      <input type="hidden" name="email" value={email} />
      <Button type="submit" variant="secondary" disabled={left > 0} loading={pending}>
        {pending ? t('auth.forgotSending') : left > 0 ? t('auth.forgotResendIn', { seconds: left }) : t('auth.forgotResend')}
      </Button>
    </form>
  )
}

/**
 * "Forgot password": asks for the account email and sends a reset link. When mobile sign-in is on,
 * a note tells mobile owners they need no password (`phoneReady`).
 */
export function ForgotPasswordForm({ phoneReady = false }: { phoneReady?: boolean }) {
  const { t } = useI18n()
  const [state, action, pending] = useActionState<ResetFormState, FormData>(requestPasswordReset, null)

  if (state?.ok && state.data?.sent) {
    return (
      <Card>
        <ConfirmationState
          title={t('auth.checkEmailTitle')}
          body={t('auth.forgotSentBody', { email: state.data.sent })}
          action={
            <div className="flex flex-col items-center gap-4">
              <p className="max-w-sm text-sm text-muted-foreground">{t('auth.forgotSpamHint')}</p>
              <ResendLink key={state.data.at} email={state.data.sent} action={action} pending={pending} />
              <Link href="/login" className={linkClass}>
                {t('auth.backToLogin')}
              </Link>
            </div>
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
      {phoneReady && (
        <p className="mt-6 rounded-2xl bg-primary-soft p-4 text-sm">
          {t('auth.forgotPhoneNote')}{' '}
          <Link href="/login" className={linkClass}>
            {t('auth.forgotPhoneLink')}
          </Link>
        </p>
      )}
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
