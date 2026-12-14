'use client'

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { sendPhoneCode, verifyPhoneCode, type PhoneCodeState, type PhoneVerifyState } from '@/app/(auth)/actions'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { FormError } from '@/components/ui/states'
import { OTP_LENGTH, OTP_RESEND_SECONDS, displayMobile, localMobileDigits } from '@/lib/auth/phone'
import { useI18n } from '@/lib/i18n/provider'
import { decodeMessage } from '@/lib/validation/messages'

/** Seconds left before another code may be asked for; the component is keyed by each send, so it restarts. */
function useResendCountdown() {
  const [left, setLeft] = useState(OTP_RESEND_SECONDS)
  useEffect(() => {
    if (left <= 0) return
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [left])
  return left
}

/** Android Chrome can read the code from the SMS (WebOTP) when the message ends with "@<site> #<code>". */
function useSmsCode(onCode: (code: string) => void) {
  const handler = useRef(onCode)
  useEffect(() => {
    handler.current = onCode
  })
  useEffect(() => {
    if (typeof window === 'undefined' || !('OTPCredential' in window)) return
    const abort = new AbortController()
    navigator.credentials
      .get({
        otp: { transport: ['sms'] },
        signal: abort.signal,
      } as CredentialRequestOptions)
      .then((credential) => {
        const code = (credential as unknown as { code?: string } | null)?.code
        if (code) handler.current(code)
      })
      .catch(() => {
        // Not supported, not allowed or cancelled: the owner types the code.
      })
    return () => abort.abort()
  }, [])
}

function fieldMessage(t: ReturnType<typeof useI18n>['t'], encoded: string | undefined) {
  if (!encoded) return null
  const { key, values } = decodeMessage(encoded)
  return t(key, values)
}

/** "Didn't get it? Send again", open after a minute. */
function ResendCode({ phone, resend, resending, resent }: { phone: string; resend: (formData: FormData) => void; resending: boolean; resent: PhoneCodeState }) {
  const { t } = useI18n()
  const left = useResendCountdown()
  return (
    <form action={resend} className="flex flex-col items-center gap-2" aria-live="off">
      <input type="hidden" name="phone" value={phone} />
      <p className="text-center text-sm text-muted-foreground">{t('auth.phone.notReceived')}</p>
      <Button type="submit" variant="secondary" disabled={left > 0} loading={resending}>
        {resending ? t('auth.phone.sending') : left > 0 ? t('auth.phone.resendIn', { seconds: left }) : t('auth.phone.resend')}
      </Button>
      {resent?.ok && left > 0 && (
        <p className="text-sm text-success" role="status">
          {t('auth.phone.resent')}
        </p>
      )}
      <FormError message={resent && !resent.ok ? t(resent.error) : null} />
    </form>
  )
}

type SendAction = (prev: PhoneCodeState, formData: FormData) => Promise<PhoneCodeState>
type VerifyAction = (prev: PhoneVerifyState, formData: FormData) => Promise<PhoneVerifyState>

interface CodeStepProps {
  phone: string
  sentAt: number
  next?: string
  onChangeNumber: () => void
  sendAction: SendAction
  verifyAction: VerifyAction
  onVerified?: () => void
}

/** Step 2: the 6-digit code from the SMS. Fills in by itself where the phone allows, and goes ahead at 6 digits. */
function CodeStep({ phone, sentAt, next, onChangeNumber, sendAction, verifyAction, onVerified }: CodeStepProps) {
  const { t } = useI18n()
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const [code, setCode] = useState('')
  const [state, verify, checking] = useActionState<PhoneVerifyState, FormData>(verifyAction, null)
  const [resent, resend, resending] = useActionState<PhoneCodeState, FormData>(sendAction, null)
  // Called once when the code is accepted (sign-in redirects instead; Settings refreshes).
  const verified = Boolean(state?.ok)
  const afterVerify = useRef(onVerified)
  useEffect(() => {
    afterVerify.current = onVerified
  })
  useEffect(() => {
    if (verified) afterVerify.current?.()
  }, [verified])
  const lastSentAt = resent?.ok && resent.data ? resent.data.at : sentAt

  const take = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, OTP_LENGTH)
    setCode(digits)
    // Submitting at 6 digits saves a tap; the server checks the code either way.
    if (digits.length === OTP_LENGTH && !checking) requestAnimationFrame(() => form.current?.requestSubmit())
  }
  useSmsCode(take)

  const codeError = state && !state.ok ? (state.fieldErrors?.code ? fieldMessage(t, state.fieldErrors.code) : t(state.error)) : null

  return (
    <div className="mt-6 flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold">{t('auth.phone.codeTitle')}</h2>
        <p className="mt-1 text-base text-muted-foreground" role="status">
          {t('auth.phone.codeSentTo', { phone: displayMobile(phone) ?? phone })}{' '}
          <button
            type="button"
            onClick={onChangeNumber}
            className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t('auth.phone.changeNumber')}
          </button>
        </p>
      </div>

      <form ref={form} action={verify} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="phone" value={phone} />
        {next && <input type="hidden" name="next" value={next} />}
        <div>
          <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
            {t('auth.phone.codeLabel')}
          </label>
          <Input
            id={id}
            name="code"
            value={code}
            onChange={(event) => take(event.target.value)}
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={OTP_LENGTH}
            autoFocus
            aria-invalid={codeError ? true : undefined}
            aria-describedby={codeError ? `${id}-error` : undefined}
            className="min-h-14 text-center font-display text-2xl font-bold tracking-[0.5em]"
          />
          {codeError && (
            <p id={`${id}-error`} className="mt-1.5 text-sm text-destructive">
              {codeError}
            </p>
          )}
        </div>
        <Button type="submit" size="xl" fullWidth loading={checking} disabled={code.length !== OTP_LENGTH}>
          {checking ? t('auth.phone.checking') : t('auth.phone.verify')}
        </Button>
      </form>

      <ResendCode key={lastSentAt} phone={phone} resend={resend} resending={resending} resent={resent} />
    </div>
  )
}

interface PhoneCodeFlowProps {
  next?: string
  sendAction?: SendAction
  verifyAction?: VerifyAction
  /** Sign-in only: "new here? the same number creates your account". */
  newHereHint?: boolean
  onVerified?: () => void
}

/**
 * Mobile number → 6-digit code by SMS → done. Used to sign in (default actions) and, in Settings, to add a
 * mobile number to an email account (its own actions).
 */
export function PhoneCodeFlow({ next, sendAction = sendPhoneCode, verifyAction = verifyPhoneCode, newHereHint, onVerified }: PhoneCodeFlowProps) {
  const { t } = useI18n()
  const id = useId()
  const [state, send, sending] = useActionState<PhoneCodeState, FormData>(sendAction, null)
  const [dismissedAt, setDismissedAt] = useState<number | null>(null)
  const sent = state?.ok && state.data && state.data.at !== dismissedAt ? state.data : null

  const phoneError = state && !state.ok ? fieldMessage(t, state.fieldErrors?.phone) : null
  const formError = state && !state.ok && !state.fieldErrors ? t(state.error) : null
  const typed = state?.ok && state.data ? (localMobileDigits(state.data.sent) ?? '') : (state?.phone ?? '')

  return sent ? (
    <CodeStep
      key={sent.at}
      phone={sent.sent}
      sentAt={sent.at}
      next={next}
      onChangeNumber={() => setDismissedAt(sent.at)}
      sendAction={sendAction}
      verifyAction={verifyAction}
      onVerified={onVerified}
    />
  ) : (
    <form action={send} className="mt-6 flex flex-col gap-4" noValidate>
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
          {t('auth.phone.label')}
        </label>
        <div className="flex items-stretch gap-2">
          <span
            aria-hidden
            className="inline-flex min-h-12 items-center rounded-xl border border-input bg-muted px-3 text-base font-semibold text-muted-foreground"
          >
            +91
          </span>
          <Input
            id={id}
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="98765 43210"
            maxLength={16}
            required
            defaultValue={typed}
            key={typed}
            autoFocus
            aria-invalid={phoneError ? true : undefined}
            aria-describedby={`${id}-hint${phoneError ? ` ${id}-error` : ''}`}
            className="min-h-12 text-lg tracking-wide"
          />
        </div>
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted-foreground">
          {t('auth.phone.hint')}
        </p>
        {phoneError && (
          <p id={`${id}-error`} className="mt-1 text-sm text-destructive">
            {phoneError}
          </p>
        )}
      </div>

      <FormError message={formError} />

      <Button type="submit" size="xl" fullWidth loading={sending}>
        {sending ? t('auth.phone.sending') : t('auth.phone.send')}
      </Button>
      {newHereHint && <p className="text-center text-sm text-muted-foreground">{t('auth.phone.newHere')}</p>}
    </form>
  )
}

/**
 * "मोबाईल नंबरने" (master prompt section 5): number → 6-digit code by SMS → in. No password.
 * The same steps sign in an existing owner and create a new owner's account.
 */
export function PhoneSignIn({ header, next }: { header: ReactNode; next?: string }) {
  return (
    <Card>
      {header}
      <PhoneCodeFlow next={next} newHereHint />
    </Card>
  )
}
