import { AuthForm } from '@/components/forms/auth-form'
import { PhoneSignIn } from '@/components/forms/phone-sign-in'
import { SignInMethods, signInMethod } from '@/components/forms/sign-in-methods'
import { phoneLoginReady } from '@/lib/auth/phone-login'
import { getTranslator } from '@/lib/i18n'
import { getVisitorLanguage } from '@/lib/i18n/visitor'

/**
 * Log in and sign up (Phase 10, Stage C): "मोबाईल नंबरने" (default once mobile sign-in is on) or "ई-मेलने".
 * Mobile shows "Coming soon" until PHONE_LOGIN is on.
 */
export async function SignInPage({ mode, next, withParam }: { mode: 'login' | 'signup'; next?: string; withParam?: unknown }) {
  const t = getTranslator(await getVisitorLanguage())
  const phoneReady = phoneLoginReady()
  const method = signInMethod(withParam, phoneReady)
  const signup = mode === 'signup'
  const header = (
    <>
      <h1 className="text-2xl font-bold">{t(signup ? 'auth.signupTitle' : 'auth.loginTitle')}</h1>
      <p className="mt-1 text-muted-foreground">{t(signup ? 'auth.signupSubtitle' : 'auth.loginSubtitle')}</p>
      <SignInMethods t={t} base={signup ? '/signup' : '/login'} current={method} phoneReady={phoneReady} next={next} />
    </>
  )
  return method === 'phone' ? <PhoneSignIn header={header} next={next} /> : <AuthForm mode={mode} next={next} header={header} />
}
