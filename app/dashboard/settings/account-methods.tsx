'use client'

import { Mail, Smartphone } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useActionState, useState, type ReactNode } from 'react'
import { PhoneCodeFlow } from '@/components/forms/phone-sign-in'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { ConfirmationState, FormError } from '@/components/ui/states'
import { useToast } from '@/components/ui/toast'
import { displayMobile } from '@/lib/auth/phone'
import { useI18n } from '@/lib/i18n/provider'
import { addEmailAction, addPhoneAction, verifyAddedPhoneAction, type AddEmailState } from './account-actions'

function Row({ icon: Icon, label, value, action }: { icon: typeof Mail; label: string; value: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1">
      <div className="flex min-w-0 items-center gap-3">
        <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="font-medium break-words">{value}</p>
        </div>
      </div>
      {action}
    </div>
  )
}

/** Email + password for an owner who signed up with a mobile number. */
function AddEmailForm({ onCancel }: { onCancel: () => void }) {
  const { t } = useI18n()
  const [state, action, pending] = useActionState<AddEmailState, FormData>(addEmailAction, null)

  if (state?.ok && state.data?.sentTo) {
    return <ConfirmationState title={t('auth.checkEmailTitle')} body={t('settings.account.emailLinkSent', { email: state.data.sentTo })} />
  }
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined
  const formError = state && !state.ok && !state.fieldErrors ? t(state.error) : null

  return (
    <form action={action} className="mt-3 flex flex-col gap-4 rounded-2xl border border-border bg-muted/40 p-4" noValidate>
      <p className="text-sm text-muted-foreground">{t('settings.account.addEmailHint')}</p>
      <FormField label={t('auth.email')} error={fieldErrors?.email}>
        <Input name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={state?.email} key={state?.email} autoFocus />
      </FormField>
      <FormField label={t('auth.password')} error={fieldErrors?.password} hint={t('auth.passwordHint')}>
        <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
      </FormField>
      <FormError message={formError} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={pending}>
          {pending ? t('common.saving') : t('settings.account.addEmail')}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  )
}

/** Mobile number → code by SMS, for an owner who signed up with an email. */
function AddPhoneForm({ onCancel }: { onCancel: () => void }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const done = () => {
    toast.success(t('settings.account.phoneAdded'))
    router.refresh()
  }
  return (
    <div className="mt-3 rounded-2xl border border-border bg-muted/40 p-4 [&>*:first-child]:mt-0">
      <PhoneCodeFlow sendAction={addPhoneAction} verifyAction={verifyAddedPhoneAction} onVerified={done} />
      <Button type="button" variant="ghost" onClick={onCancel} className="mt-2">
        {t('common.cancel')}
      </Button>
    </div>
  )
}

/**
 * Settings → Account: the mobile number and the email of this one account (master prompt section 5,
 * "one person, one account"). The missing one can be added; mobile shows "Coming soon" until it is on.
 */
export function AccountMethods({ email, phone, phoneReady }: { email: string | null; phone: string | null; phoneReady: boolean }) {
  const { t } = useI18n()
  const [open, setOpen] = useState<'email' | 'phone' | null>(null)
  const notAdded = <span className="text-muted-foreground">{t('settings.account.notAdded')}</span>

  const phoneAction = phone ? undefined : phoneReady ? (
    open !== 'phone' && (
      <Button type="button" variant="secondary" onClick={() => setOpen('phone')}>
        {t('settings.account.addPhone')}
      </Button>
    )
  ) : (
    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-ink">{t('common.comingSoon')}</span>
  )
  const emailAction =
    email || open === 'email' ? undefined : (
      <Button type="button" variant="secondary" onClick={() => setOpen('email')}>
        {t('settings.account.addEmail')}
      </Button>
    )

  return (
    <div className="grid gap-3">
      <div>
        <Row icon={Smartphone} label={t('settings.account.phone')} value={displayMobile(phone) ?? notAdded} action={phoneAction} />
        {!phone && phoneReady && open === 'phone' && <AddPhoneForm onCancel={() => setOpen(null)} />}
      </div>
      <div>
        <Row icon={Mail} label={t('settings.email')} value={email ?? notAdded} action={emailAction} />
        {!email && open === 'email' && <AddEmailForm onCancel={() => setOpen(null)} />}
      </div>
    </div>
  )
}
