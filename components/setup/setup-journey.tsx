import 'server-only'
import { ArrowRight, CheckCircle2, ExternalLink, Gift, PartyPopper } from 'lucide-react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { StatusBadge } from '@/components/ui/status-badge'
import { StepCard } from '@/components/ui/step-card'
import { setupStepPath, type SetupStatus } from '@/lib/config/setup'
import { siteAddress } from '@/lib/config/website'
import { ownerSiteUrl } from '@/lib/website/visits'
import type { SetupState } from '@/lib/data/setup'
import type { MessageKey, Translate } from '@/lib/i18n'
import { SETUP_STEP_ICONS } from '@/lib/setup/guides'
import type { StepState, SetupSummary } from '@/lib/setup/status'
import { cn } from '@/lib/utils/cn'
import { FinishSetupButton } from './setup-buttons'

/** The status word on a card: a more exact one when there is one ("Google तपासत आहे"), else the plain status. */
export function statusLabel(state: StepState, t: Translate): string {
  return t(state.detail ? (`setup.detail.${state.detail}` as MessageKey) : (`setup.status.${state.status}` as MessageKey))
}

const ACTION_KEYS: Record<SetupStatus, MessageKey> = {
  NOT_STARTED: 'setup.action.start',
  LATER: 'setup.action.start',
  IN_PROGRESS: 'setup.action.continue',
  YOUR_TURN: 'setup.action.continue',
  BEING_CHECKED: 'setup.action.continue',
  NEEDS_ATTENTION: 'setup.action.fix',
  DONE: 'setup.action.view',
}

const stepTitle = (state: StepState, t: Translate) => t(`setup.step.${state.step}.title` as MessageKey)
const stepBody = (state: StepState, t: Translate) => t(`setup.step.${state.step}.body` as MessageKey)

/** "{done} / {total} पायऱ्या पूर्ण" — counted from real statuses only. */
export function SetupCount({ summary, t, className }: { summary: SetupSummary; t: Translate; className?: string }) {
  const label = t('setup.count', { done: summary.doneCount, total: summary.requiredCount })
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      <Progress value={(summary.doneCount / Math.max(summary.requiredCount, 1)) * 100} label={label} />
    </div>
  )
}

/** The one next step, with one big button (Lite home and the journey page). */
export function SetupNext({ next, t }: { next: StepState; t: Translate }) {
  const Icon = SETUP_STEP_ICONS[next.step]
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-snug font-bold">{stepTitle(next, t)}</p>
          <p className="mt-0.5 text-base text-muted-foreground">{stepBody(next, t)}</p>
          <StatusBadge status={next.status} label={statusLabel(next, t)} className="mt-2" />
        </div>
      </div>
      <Link href={setupStepPath(next.step)} className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
        {t(ACTION_KEYS[next.status])}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </div>
  )
}

/** Every step with its real status and one button. */
export function StepList({ summary, t }: { summary: SetupSummary; t: Translate }) {
  return (
    <ul className="flex flex-col gap-3">
      {summary.steps.map((state) => (
        <li key={state.step}>
          <StepCard
            icon={SETUP_STEP_ICONS[state.step]}
            title={stepTitle(state, t)}
            why={stepBody(state, t)}
            meta={state.required || state.detail === 'metaPending' || statusLabel(state, t) === t('setup.optional') ? undefined : t('setup.optional')}
            status={state.status}
            statusLabel={statusLabel(state, t)}
            action={
              <Link
                href={setupStepPath(state.step)}
                className={buttonVariants({ variant: state.status === 'DONE' ? 'ghost' : 'secondary', className: 'whitespace-nowrap' })}
                aria-label={`${t(ACTION_KEYS[state.status])}: ${stepTitle(state, t)}`}
              >
                {t(ACTION_KEYS[state.status])}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            }
          />
        </li>
      ))}
    </ul>
  )
}

/** "सगळं तयार!" — what is really live now, with links; then the move to Pro. */
export function SetupFinish({
  state,
  accountNames,
  freeMonth,
  trialPlanName = null,
  t,
}: {
  state: SetupState
  accountNames: { channel: string; name: string }[]
  /** "चला, सुरू करूया" also starts the free Starter month (Automatic path, Free plan, not given before; Stage E). */
  freeMonth: boolean
  /** The plan being tried free right now: starting the free month ends that trial (owner's decision 2026-12-12). */
  trialPlanName?: string | null
  t: Translate
}) {
  const { summary, website, business, setup } = state
  const live: { key: string; label: string; value: string; href?: string; external?: boolean }[] = []
  if (website?.status === 'PUBLISHED') live.push({ key: 'web', label: t('setup.step.WEBSITE.title'), value: siteAddress(website.slug), href: ownerSiteUrl(website.slug), external: true })
  if (business.google_business_url) live.push({ key: 'google', label: t('setup.step.GOOGLE_PROFILE.title'), value: t('setup.finish.openMaps'), href: business.google_business_url, external: true })
  for (const a of accountNames) live.push({ key: `${a.channel}-${a.name}`, label: t(`publishing.channel.${a.channel}` as MessageKey), value: a.name })
  if (setup?.google_review_url) live.push({ key: 'qr', label: t('setup.step.REVIEW_QR.title'), value: t('setup.finish.openQr'), href: '/dashboard/setup/review-qr' })

  return (
    <section aria-labelledby="finish-title" className="overflow-hidden rounded-3xl border-2 border-success/30 bg-card shadow-card">
      <div className="flex flex-col items-center gap-2 bg-success-soft px-4 py-5 text-center">
        <PartyPopper aria-hidden className="size-10 text-success" />
        <h2 id="finish-title" className="font-display text-2xl font-bold text-success">
          {t('setup.finish.title')}
        </h2>
        <p className="text-base">{t('setup.finish.body')}</p>
      </div>
      <ul className="flex flex-col gap-2 p-4">
        {live.map((item) => (
          <li key={item.key} className="flex items-center gap-3 rounded-2xl border border-border p-3">
            <CheckCircle2 aria-hidden className="size-5 shrink-0 text-success" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-muted-foreground">{item.label}</p>
              {item.href ? (
                <a
                  href={item.href}
                  {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="inline-flex min-h-11 items-center gap-1 font-semibold break-all text-primary hover:underline"
                >
                  {item.value}
                  {item.external && <ExternalLink aria-hidden className="size-4 shrink-0" />}
                </a>
              ) : (
                <p className="font-semibold break-words">{item.value}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 border-t border-border p-4">
        {/* A Manual shop that finished, then paid for Automatic, still gets the free month it was promised. */}
        {summary.celebrated && !freeMonth ? (
          <p className="text-center text-sm text-muted-foreground">{t('setup.finish.finished')}</p>
        ) : (
          <>
            <p className="text-center text-sm text-muted-foreground">{t('setup.finish.next')}</p>
            {freeMonth && (
              <p className="flex items-center justify-center gap-2 rounded-2xl bg-accent-soft p-3 text-center text-base font-semibold text-accent-ink">
                <Gift aria-hidden className="size-5 shrink-0" />
                {t('setup.finish.freeMonth')}
              </p>
            )}
            {freeMonth && trialPlanName && <p className="text-center text-sm text-muted-foreground">{t('setup.finish.trialEnds', { plan: trialPlanName })}</p>}
            <FinishSetupButton />
          </>
        )}
      </div>
    </section>
  )
}
