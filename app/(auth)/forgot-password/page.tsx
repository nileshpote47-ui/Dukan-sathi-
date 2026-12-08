import type { Metadata } from 'next'
import { ForgotPasswordForm } from '@/components/forms/password-reset-forms'
import { phoneLoginReady } from '@/lib/auth/phone-login'

export const metadata: Metadata = { title: 'Forgot password' }

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm phoneReady={phoneLoginReady()} />
}
