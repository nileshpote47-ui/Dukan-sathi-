import { AlertTriangle, CheckCircle2, ChevronRight, Circle, Info, MapPin, ThumbsUp } from 'lucide-react'
import Link from 'next/link'
import { Progress } from '@/components/ui/progress'
import { GOOGLE_HAND_CHECKS, GOOGLE_HEALTH_FIX, type GoogleHealthBand, type GoogleHealthCheck } from '@/lib/config/google-health'
import { NEARBY_PATH } from '@/lib/config/nearby'
import { setupStepPath, type SetupStep } from '@/lib/config/setup'
import type { MessageKey, Translate } from '@/lib/i18n'
import type { GoogleHealth } from '@/lib/setup/google-health'
import { cn } from '@/lib/utils/cn'

const BAND_STYLE: Record<GoogleHealthBand, { icon: typeof ThumbsUp; className: string }> = {
  good: { icon: ThumbsUp, className: 'bg-success-soft text-success' },
  fair: { icon: Info, className: 'bg-accent-soft text-accent-ink' },
  weak: { icon: AlertTriangle, className: 'bg-destructive-soft text-destructive' },
}

/** The Google Maps link box on the Google step (the score card's "भरा" for the link jumps there). */
export const GOOGLE_LINK_ANCHOR = 'google-link'

/**
 * Where the owner fixes one check. Profile questions open their own screen in Lite; in Pro they are on the
 * business edit page (the logo on the Brand Kit). A setup step the owner is already on is not linked to itself:
 * the link jumps to its box on the same page.
 */
export function googleHealthFixHref(check: GoogleHealthCheck, lite: boolean, here?: SetupStep): string {
  const fix = GOOGLE_HEALTH_FIX[check]
  if ('setup' in fix) return fix.setup === here && fix.setup === 'GOOGLE_PROFILE' ? `#${GOOGLE_LINK_ANCHOR}` : setupStepPath(fix.setup)
  if (lite) return `/profile/${fix.profile}`
  return fix.profile === 'photo' ? '/dashboard/my-dukaan#brand-kit' : '/dashboard/business/edit'
}

/** One line for My Dukaan: the score and its words. */
export function GoogleHealthLine({ health, t }: { health: GoogleHealth; t: Translate }) {
  const { icon: Icon, className } = BAND_STYLE[health.band]
  return (
    <span className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold">{t('googleHealth.short', { score: health.score })}</span>
      <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', className)}>
        <Icon aria-hidden className="size-3.5" />
        {t(`googleHealth.band.${health.band}` as MessageKey)}
      </span>
    </span>
  )
}

/**
 * Google profile health score (competitor feature list, stage 1): the score out of 100, what each part is worth,
 * a link to fix each open part, and the things only the owner can check on Google itself. Built only from what the
 * shop saved in DukaanSathi; the card says so.
 */
export function GoogleHealthCard({ health, t, lite, here }: { health: GoogleHealth; t: Translate; lite: boolean; here?: SetupStep }) {
  const { icon: BandIcon, className: bandClass } = BAND_STYLE[health.band]
  return (
    <section aria-labelledby="google-health-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
      <h2 id="google-health-title" className="font-display text-lg font-bold">
        {t('googleHealth.title')}
      </h2>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p className="font-display text-4xl font-bold tabular-nums">
          {health.score}
          <span className="text-lg font-medium text-muted-foreground"> / 100</span>
        </p>
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold', bandClass)}>
          <BandIcon aria-hidden className="size-4" />
          {t(`googleHealth.band.${health.band}` as MessageKey)}
        </span>
      </div>
      <Progress value={health.score} label={t('googleHealth.title')} />
      <p className="text-sm text-muted-foreground">{t('googleHealth.source')}</p>

      <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border">
        {health.items.map((item) => (
          <li key={item.check} className="flex items-center gap-3 p-3">
            {item.done ? (
              <CheckCircle2 aria-hidden className="size-5 shrink-0 text-success" />
            ) : (
              <Circle aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            )}
            <span className="min-w-0 flex-1">
              <span className={cn('block text-sm', item.done ? 'text-muted-foreground' : 'font-semibold')}>
                {t(`googleHealth.check.${item.check}` as MessageKey)}
              </span>
              <span className="block text-xs text-muted-foreground">
                {t(item.done ? 'googleHealth.pointsDone' : 'googleHealth.pointsOpen', { n: item.points })}
              </span>
            </span>
            {!item.done && (
              <Link
                href={googleHealthFixHref(item.check, lite, here)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-3 text-sm font-semibold',
                  item.check === health.next ? 'bg-primary text-primary-foreground' : 'text-primary hover:bg-primary-soft',
                )}
              >
                {t('googleHealth.fix')}
                <ChevronRight aria-hidden className="size-4" />
              </Link>
            )}
          </li>
        ))}
      </ul>

      <details className="rounded-2xl bg-muted/60 p-3 text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{t('googleHealth.handTitle')}</summary>
        <p className="mb-2 text-muted-foreground">{t('googleHealth.handHelp')}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {GOOGLE_HAND_CHECKS.map((check) => (
            <li key={check}>{t(`googleHealth.hand.${check}` as MessageKey)}</li>
          ))}
        </ul>
      </details>

      {/* Competitor features stage 8: the shop's Google stars and reviews next to nearby shops, once a month. */}
      <Link
        href={NEARBY_PATH}
        className="flex min-h-12 items-center gap-3 rounded-2xl border border-border px-3 py-2 font-medium transition hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-ring"
      >
        <MapPin aria-hidden className="size-5 shrink-0 text-primary" />
        <span className="min-w-0 flex-1">{t('nearby.entry')}</span>
        <ChevronRight aria-hidden className="size-4 shrink-0" />
      </Link>
    </section>
  )
}
