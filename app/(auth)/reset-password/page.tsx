import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ResetPasswordForm } from '@/components/forms/password-reset-forms'
import { getCurrentUser } from '@/lib/auth/dal'

export const metadata: Metadata = { title: 'Set a new password' }

/** Opened by the reset link (which signs the owner in on /auth/confirm). Without that session, ask for a new link. */
export default async function ResetPasswordPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/forgot-password')
  return <ResetPasswordForm />
}
