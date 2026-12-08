import type { Metadata } from 'next'
import { SignInPage } from '@/components/forms/sign-in-page'

export const metadata: Metadata = { title: 'Create account' }

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const { with: withParam } = await searchParams
  return <SignInPage mode="signup" withParam={withParam} />
}
