import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { toFormValues } from '@/lib/validation/business-values'
import { Logo } from '@/components/layout/logo'
import { SkipLink } from '@/components/layout/skip-link'
import { Providers } from '@/components/providers'
import { getBusiness, getProfile, requireUser } from '@/lib/auth/dal'
import { DEFAULT_LANGUAGE, isLanguageCode } from '@/lib/config/languages'
import { getMessages, getTranslator } from '@/lib/i18n'
import { getVisitorLanguage } from '@/lib/i18n/visitor'
import { liteModeEnabled } from '@/lib/modes/mode'
import { ONBOARDING_STEPS } from '@/lib/validation/business'
import type { Tables } from '@/types/database'
import { OnboardingWizard } from './onboarding-wizard'

export const metadata: Metadata = { title: 'Set up your business' }

/** First step that still needs input, so returning users continue where they stopped. */
function resumeStep(business: Tables<'businesses'> | null): number {
  if (!business) return 0
  if (!business.phone) return ONBOARDING_STEPS.indexOf('contact')
  if (!business.village || !business.district || !business.state) return ONBOARDING_STEPS.indexOf('location')
  return ONBOARDING_STEPS.indexOf('language')
}

export default async function OnboardingPage() {
  // With Lite on (Phase 10), new shops answer one question per screen instead (/profile).
  if (liteModeEnabled()) redirect('/profile')
  await requireUser()
  const [business, profile] = await Promise.all([getBusiness(), getProfile()])
  if (business?.onboarding_completed_at) redirect('/dashboard')

  // New profiles start in English; a visitor who chose मराठी/हिन्दी on the public pages keeps it
  // (pre-selected on the language step and saved there).
  const saved = profile?.preferred_language
  const locale = saved && saved !== DEFAULT_LANGUAGE && isLanguageCode(saved) ? saved : await getVisitorLanguage()

  return (
    <Providers locale={locale} messages={getMessages(locale)}>
      <div className="flex min-h-dvh flex-col px-4 py-6">
        <SkipLink label={getTranslator(locale)('common.skipToContent')} />
        <header className="mx-auto w-full max-w-xl">
          <Logo href="/onboarding" />
        </header>
        <main id="main" tabIndex={-1} className="mt-6 flex-1 outline-none">
          <OnboardingWizard
            initialValues={{ ...toFormValues(business, profile), preferredLanguage: locale }}
            initialStep={resumeStep(business)}
            resumed={Boolean(business)}
          />
        </main>
      </div>
    </Providers>
  )
}
