import 'server-only'
import { ArrowRight, CheckCircle2, ChevronRight, Globe, Store } from 'lucide-react'
import Link from 'next/link'
import { SetupCount, SetupNext } from '@/components/setup/setup-journey'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { SetupState } from '@/lib/data/setup'
import type { Translate } from '@/lib/i18n'
import type { ProfileProgress } from '@/lib/profile/progress'
import { cn } from '@/lib/utils/cn'

/** Show the card until the shop's details are complete and the setup journey is done. */
export function needsSetupCard(progress: ProfileProgress, setup: SetupState | null): boolean {
  return !progress.complete || !setup?.summary.path || !setup.summary.complete
}

/**
 * "आता हे करूया" on Home (feature cleanup stage 3, one app instead of Lite and Pro; taken from the former Lite home):
 * ONE next step, first the shop's details, then the setup journey's next step with its true status.
 * Home shows it only while something is left (needsSetupCard).
 */
export function SetupNextCard({ progress, setup, t }: { progress: ProfileProgress; setup: SetupState | null; t: Translate }) {
  return (
    <section aria-labelledby="next-title" data-testid="setup-next-card" className="overflow-hidden rounded-3xl border-2 border-primary/30 bg-card shadow-card">
      <h2 id="next-title" className="bg-brand px-4 py-3 font-display text-lg font-bold text-brand-foreground">
        {t('liteHome.next.title')}
      </h2>
      {!progress.requiredDone && progress.next ? (
        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-start gap-3">
            <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Store className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-snug font-bold">{t('liteHome.profile.title')}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t('liteHome.profile.body', { done: progress.done, total: progress.total })}</p>
              <Progress value={(progress.done / progress.total) * 100} label={t('liteHome.profile.title')} className="mt-2" />
            </div>
          </div>
          <Link href={`/profile/${progress.next}`} className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
            {t('liteHome.profile.start')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4 p-4">
          {progress.complete && (
            <p className="flex items-center gap-2 font-semibold text-success">
              <CheckCircle2 aria-hidden className="size-5" />
              {t('liteHome.profileDone')}
            </p>
          )}
          {!setup?.summary.path ? (
            <>
              <div className="flex items-start gap-3">
                <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <Globe className="size-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg leading-snug font-bold">{t('liteHome.setup.title')}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t('liteHome.setup.body')}</p>
                </div>
              </div>
              <Link href="/dashboard/setup" className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
                {t('liteHome.setup.start')}
                <ArrowRight aria-hidden className="size-5" />
              </Link>
            </>
          ) : setup.summary.next && !setup.summary.complete ? (
            <>
              <SetupCount summary={setup.summary} t={t} />
              <SetupNext next={setup.summary.next} t={t} />
              <Link href="/dashboard/setup" className="inline-flex min-h-11 items-center justify-center gap-1 text-sm font-semibold text-primary hover:underline">
                {t('liteHome.setup.allSteps')}
                <ChevronRight aria-hidden className="size-4" />
              </Link>
            </>
          ) : null}
          {/* The optional answers (photo, about, products, hours) stay one tap away. */}
          {progress.next && (
            <Link
              href={`/profile/${progress.next}`}
              className="inline-flex min-h-11 items-center justify-between gap-2 rounded-2xl border border-border px-3 text-sm font-semibold text-foreground hover:border-primary/40"
            >
              <span className="flex items-center gap-2">
                <Store aria-hidden className="size-4 text-primary" />
                {t('liteHome.profile.title')}
              </span>
              <span className="flex items-center gap-1 text-muted-foreground">
                {t('liteHome.profile.body', { done: progress.done, total: progress.total })}
                <ChevronRight aria-hidden className="size-4" />
              </span>
            </Link>
          )}
        </div>
      )}
    </section>
  )
}
