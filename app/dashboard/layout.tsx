import type { ReactNode } from 'react'
import { AttentionBell, MobileNav, Sidebar, type ShellInfo } from '@/components/layout/dashboard-nav'
import { Logo } from '@/components/layout/logo'
import { OfflineBar } from '@/components/layout/offline-bar'
import { SkipLink } from '@/components/layout/skip-link'
import { Providers } from '@/components/providers'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { getAttentionSummary } from '@/lib/data/publishing'
import { countPendingAutopilot } from '@/lib/data/autopilot'
import { getRenewals } from '@/lib/data/renewals'
import { formatLocation } from '@/lib/utils/business'
import { DEFAULT_LANGUAGE, isLanguageCode } from '@/lib/config/languages'

/**
 * Protected dashboard shell. requireOnboardedBusiness() verifies the session
 * (redirects to /login) and sends users without a finished business to /onboarding.
 * One app for every owner (feature cleanup stage 3, owner's choice 2026-12-17): no Lite | Pro switch.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { business, profile } = await requireOnboardedBusiness()
  const locale = profile?.preferred_language ?? 'en'
  const t = getTranslator(locale)
  const shell: ShellInfo = {
    businessName: business.business_name,
    businessMeta: [t(`category.${business.business_category}` as MessageKey), formatLocation(business)].filter(Boolean).join(' · '),
    attention: await (async () => {
      const [summary, autopilotPending, renewals] = await Promise.all([getAttentionSummary(), countPendingAutopilot(), getRenewals()])
      return { ...summary, autopilotPending, renewals: renewals.count }
    })(),
  }

  return (
    <Providers locale={locale}>
      <div lang={isLanguageCode(locale) ? locale : DEFAULT_LANGUAGE} className="min-h-dvh md:grid md:grid-cols-[17rem_1fr]">
        <SkipLink label={t('common.skipToContent')} />
        <aside className="hidden border-r border-border bg-card p-4 md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:gap-6">
          <div className="flex items-center justify-between gap-2">
            <Logo href="/dashboard" />
            <AttentionBell attention={shell.attention} />
          </div>
          <Sidebar shell={shell} />
        </aside>

        <div className="flex min-w-0 flex-col">
          {/* Phone header in the logo's green: matches the installed app's status bar (theme colour). */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-2 bg-brand px-4 py-2 text-brand-foreground shadow-[0_6px_20px_-12px_rgb(2_63_46/0.7)] md:hidden">
            <Logo href="/dashboard" onDark />
            {/* The shop's name is on Home and My Dukaan; here it was always cut off ("Shree Ganes…"). */}
            <AttentionBell attention={shell.attention} className="border-white/20 bg-white/10 text-brand-foreground hover:bg-white/20" />
          </header>
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-28 outline-none md:px-8 md:pt-10 md:pb-12">
            {children}
          </main>
        </div>
      </div>
      <MobileNav />
      <OfflineBar />
    </Providers>
  )
}
