import { ChevronRight, CreditCard, Link2, ListChecks, MapPin, Palette, Pencil, Phone, MessageCircle } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { UsageList } from '@/components/billing/usage-list'
import { LogoutButton } from '@/components/layout/dashboard-nav'
import { LiteMyDukaan } from '@/components/lite/lite-my-dukaan'
import { SetupCount } from '@/components/setup/setup-journey'
import { GoogleHealthLine } from '@/components/setup/google-health-card'
import { setupStepPath } from '@/lib/config/setup'
import { googleProfileHealth } from '@/lib/setup/google-health'
import { BrandKitEditor } from '@/components/my-dukaan/brand-kit-editor'
import { WebsiteVisitsCard } from '@/components/website/website-visits-card'
import { AccountStatusBadge, ChannelLabel } from '@/components/publishing/badges'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { MORE_SECTIONS, NAV_GROUPS } from '@/lib/config/navigation'
import { getBillingOverview } from '@/lib/data/billing'
import { getBrandKit } from '@/lib/data/brand-kit'
import { getSetupState } from '@/lib/data/setup'
import { getWebsiteVisits } from '@/lib/data/website-visits'
import { listSocialAccounts } from '@/lib/data/publishing'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'
import { formatLocation, profileCompletion } from '@/lib/utils/business'
import { cn } from '@/lib/utils/cn'
import { intlLocale } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'My Dukaan' }

/** Sections with their own card on this page (they open from the card's link). */
const ON_CARDS = new Set(['/dashboard/accounts', '/dashboard/billing'])

/**
 * My Dukaan (dashboard redesign, 2026-12-06): the shop at a glance. Brand Kit (logo and colours), address
 * and phone, connected accounts, plan and billing, and every other section of the app.
 */
export default async function MyDukaanPage() {
  const [{ business: b, profile }, mode] = await Promise.all([requireOnboardedBusiness(), getModeState()])
  // Lite (Phase 10, Stage C): the shop as customers see it, with "बदला" on each part.
  if (mode.mode === 'LITE') return <LiteMyDukaan business={b} profile={profile} />
  const [kit, accounts, billing, setup, visits] = await Promise.all([getBrandKit(), listSocialAccounts(), getBillingOverview(), getSetupState(), getWebsiteVisits()])
  const t = getTranslator(profile?.preferred_language)
  const completion = profileCompletion(b)
  const address = [b.address_line, formatLocation(b)].filter(Boolean).join(', ')
  const contactRows: { icon: typeof Phone; label: MessageKey; value: string | null }[] = [
    { icon: MapPin, label: 'myDukaan.address', value: address || null },
    { icon: Phone, label: 'field.phone', value: b.phone },
    { icon: MessageCircle, label: 'field.whatsapp', value: b.whatsapp_number },
  ]

  return (
    <div className="flex flex-col gap-5">
      {/* Shop header in the owner's own brand colour. */}
      <header className="flex items-center gap-4 rounded-3xl bg-brand p-4 text-brand-foreground shadow-[0_22px_44px_-24px_rgb(2_63_46/0.85)]">
        <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-sm">
          {kit.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed link from storage
            <img src={kit.logoUrl} alt={t('brandKit.logo')} className="size-full object-contain" />
          ) : (
            <span aria-hidden className="font-display text-3xl font-bold" style={{ color: kit.primary }}>
              {Array.from(b.business_name.trim())[0] ?? '?'}
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl font-bold">{b.business_name}</h1>
          <p className="truncate text-sm text-brand-foreground/80">
            {[t(`category.${b.business_category}` as MessageKey), b.village || b.district].filter(Boolean).join(' · ')}
          </p>
        </div>
        <Link
          href="/dashboard/business/edit"
          aria-label={t('business.edit')}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Pencil aria-hidden className="size-5" />
        </Link>
      </header>

      {completion < 100 && (
        <Link
          href="/dashboard/business/edit"
          className="flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 transition hover:border-accent focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t('dashboard.completeBusinessTitle')}</span>
            <span className="mt-1.5 flex items-center gap-3">
              <Progress value={completion} label={t('dashboard.completion')} className="max-w-48 flex-1 bg-card" />
              <span className="text-sm font-medium">{completion}%</span>
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}

      <Card id="brand-kit" className="scroll-mt-20">
        <CardTitle className="flex items-center gap-2">
          <Palette aria-hidden className="size-5 text-primary" />
          {t('brandKit.title')}
        </CardTitle>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">{t('brandKit.subtitle')}</p>
        <BrandKitEditor kit={kit} businessName={b.business_name} />
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{t('myDukaan.contact')}</CardTitle>
          <Link href="/dashboard/business/edit" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            <Pencil aria-hidden className="size-4" />
            {t('common.edit')}
          </Link>
        </div>
        <ul className="mt-3 flex flex-col gap-3">
          {contactRows.map(({ icon: Icon, label, value }) => (
            <li key={label} className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 pt-0.5">
                <span className="block text-xs text-muted-foreground">{t(label)}</span>
                <span className={value ? 'block break-words font-medium' : 'block text-muted-foreground'}>{value ?? t('common.notAdded')}</span>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {/* The setup journey (Phase 10, Stage D): website, Google profile, Facebook, Instagram, Review QR, step by step. */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <ListChecks aria-hidden className="size-5 text-primary" />
            {t('setup.title')}
          </CardTitle>
          <Link href="/dashboard/setup" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            {setup?.summary.path ? t('setup.allSteps') : t('liteHome.setup.start')}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>
        {setup?.summary.path ? (
          <SetupCount summary={setup.summary} t={t} className="mt-3" />
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">{t('liteHome.setup.body')}</p>
        )}
        {/* Google profile health score (competitor feature list, stage 1), from the shop's saved details. */}
        {setup?.summary.path && (
          <Link
            href={setupStepPath('GOOGLE_PROFILE')}
            className="mt-3 flex min-h-11 items-center gap-2 rounded-2xl bg-muted/60 px-3 py-2 transition hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="min-w-0 flex-1">
              <GoogleHealthLine health={googleProfileHealth({ business: b, reviewUrl: setup.setup?.google_review_url ?? null })} t={t} />
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0" />
          </Link>
        )}
      </Card>

      {/* Competitor features stage 16: how many people opened the shop's website (owner only). */}
      {visits && <WebsiteVisitsCard visits={visits} t={t} locale={intlLocale(profile?.preferred_language)} />}

      <Card>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Link2 aria-hidden className="size-5 text-primary" />
            {t('nav.accounts')}
          </CardTitle>
          <Link href="/dashboard/accounts" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            {t('myDukaan.manage')}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>
        {accounts.length === 0 ? (
          <div className="mt-3 flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">{t('myDukaan.noAccounts')}</p>
            <Link href="/dashboard/accounts" className={buttonVariants({})}>
              {t('publishing.connectFirst')}
            </Link>
          </div>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-border">
            {accounts.map((a) => (
              <li key={a.id} className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  <ChannelLabel channel={a.channel} t={t} className="text-sm font-semibold" />
                  <span className="block truncate text-sm text-muted-foreground">{a.external_account_name}</span>
                </span>
                <AccountStatusBadge status={a.status} t={t} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <CreditCard aria-hidden className="size-5 text-primary" />
            {t('billing.yourPlan', { plan: billing.currentPlan.name })}
          </CardTitle>
          <Link href="/dashboard/billing" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            {t('billing.manage')}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{t(`billing.state.${billing.state}` as MessageKey)}</p>
        <details className="group mt-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-primary [&::-webkit-details-marker]:hidden">
            <ChevronRight aria-hidden className="size-4 transition group-open:rotate-90" />
            {t('dashboard.seeUsage')}
          </summary>
          <div className="mt-2">
            <UsageList usage={billing.usage} t={t} compact />
          </div>
        </details>
      </Card>

      {/* Every other section, in the sidebar's groups (Phase 10, Stage F). Accounts and Billing have their cards above.
          Sections not built yet (Inbox, kept off the bottom tabs: owner's decision 2026-12-11) come last, under "Coming soon". */}
      <section aria-labelledby="more-title" className="flex flex-col gap-4">
        <h2 id="more-title" className="font-display text-lg font-bold">
          {t('myDukaan.more')}
        </h2>
        {[...NAV_GROUPS, 'soon' as const].map((group) => {
          const items = MORE_SECTIONS.filter((item) =>
            group === 'soon' ? item.comingSoon : item.group === group && !item.comingSoon && !ON_CARDS.has(item.href),
          )
          if (items.length === 0) return null
          const soon = group === 'soon'
          return (
            <div key={group}>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                {soon ? t('common.comingSoon') : t(`nav.group.${group}` as MessageKey)}
              </h3>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex h-full min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border p-2 text-center text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-ring',
                        soon
                          ? 'border-dashed border-border bg-muted/40 text-muted-foreground hover:border-primary/50 active:bg-muted'
                          : 'border-border bg-card shadow-card hover:-translate-y-0.5 hover:border-primary/50 active:bg-muted/70',
                      )}
                    >
                      <span className={cn('flex size-11 items-center justify-center rounded-full', soon ? 'bg-muted' : 'bg-primary-soft text-primary')}>
                        <item.icon aria-hidden className="size-5" />
                      </span>
                      <span className="leading-tight">{t(item.labelKey)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </section>

      <LogoutButton className="border border-border bg-card" />
    </div>
  )
}
