import { BookOpen, ChevronRight, Mail, Phone } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/layout/page-header'
import { AskBox } from '@/components/setup/ask-box'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { SETUP_STEPS, setupStepPath } from '@/lib/config/setup'
import { siteConfig } from '@/lib/config/site'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { SETUP_STEP_ICONS } from '@/lib/setup/guides'
import { isAIConfigured } from '@/services/ai/provider'

export const metadata: Metadata = { title: 'Help' }

/**
 * मदत (Phase 10, Stages C–D; Lite's third tab, also open in Pro). Real ways to reach us (site settings), the written
 * step guides (free, unlimited) and "मला समजलं नाही, विचारा" for a general setup question (10 AI answers a day).
 */
export default async function HelpPage() {
  const { profile } = await requireOnboardedBusiness()
  const t = getTranslator(profile?.preferred_language)
  const phone = siteConfig.supportPhone
  const email = siteConfig.supportEmail
  const contacts: { href: string; icon: typeof Phone; label: MessageKey; value: string }[] = [
    ...(phone ? [{ href: `tel:${phone.replace(/[^\d+]/g, '')}`, icon: Phone, label: 'help.call' as const, value: phone }] : []),
    ...(email ? [{ href: `mailto:${email}`, icon: Mail, label: 'help.email' as const, value: email }] : []),
  ]

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('help.title')} description={t('help.subtitle')} />

      <section aria-labelledby="help-contact" className="rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="help-contact" className="font-display text-lg font-bold">
          {t('help.contactTitle')}
        </h2>
        {contacts.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {contacts.map(({ href, icon: Icon, label, value }) => (
              <li key={href}>
                <a
                  href={href}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border border-border px-3 py-2 transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t(label)}</span>
                    <span className="block truncate text-sm text-muted-foreground">{value}</span>
                  </span>
                  <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">{t('help.noContact')}</p>
        )}
        <Link href="/contact" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline">
          {t('help.contactPage')}
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      </section>

      <section aria-labelledby="help-guides" className="rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="help-guides" className="flex items-center gap-2 font-display text-lg font-bold">
          <BookOpen aria-hidden className="size-5 text-primary" />
          {t('help.guides.title')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('help.guides.body')}</p>
        <ul className="mt-3 flex flex-col gap-2">
          {SETUP_STEPS.map((step) => {
            const Icon = SETUP_STEP_ICONS[step]
            return (
              <li key={step}>
                <Link
                  href={setupStepPath(step)}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border border-border px-3 py-2 transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1 font-semibold">{t(`setup.step.${step}.title` as MessageKey)}</span>
                  <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <AskBox topic="GENERAL" available={isAIConfigured()} />
    </div>
  )
}
