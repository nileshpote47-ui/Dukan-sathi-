import type { Metadata } from 'next'
import { SignInPage } from '@/components/forms/sign-in-page'
import { safeNextPath } from '@/lib/validation/auth'

export const metadata: Metadata = { title: 'Log in' }

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { next, with: withParam } = await searchParams
  const target = safeNextPath(typeof next === 'string' ? next : undefined, '')
  return <SignInPage mode="login" next={target || undefined} withParam={withParam} />
}
