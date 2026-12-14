import { Clock, Hourglass, RefreshCw, TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { ForgetStudy, StudyConsent, type ConsentRow } from '@/components/study/study-panels'
import { StudyView } from '@/components/study/study-view'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { LANGUAGES } from '@/lib/config/languages'
import { STUDY_PATH } from '@/lib/config/synqora'
import { listOfferings } from '@/lib/data/offerings'
import { getStudyPage } from '@/lib/data/synqora'
import { getTranslator } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'
import { stepHref } from '@/lib/profile/journey'
import { studyAvailable } from '@/lib/services/synqora'
import { buildStudyIntake, type StudyIntake } from '@/lib/synqora/intake'
import { canAskAgain, studyState } from '@/lib/synqora/month'
import { cn } from '@/lib/utils/cn'
import { formatLongDate, intlLocale } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Study of my business' }

/** The consent screen's rows: exactly what is sent (salesMode is chosen on the screen). */
function consentRows(intake: StudyIntake): ConsentRow[] {
  const language = LANGUAGES.find((item) => item.code === intake.language)
  return [
    { labelKey: 'study.field.businessName', value: intake.businessName },
    { labelKey: 'study.field.description', value: intake.description },
    { labelKey: 'study.field.pincode', value: intake.pincode },
    { labelKey: 'study.field.city', value: intake.city },
    { labelKey: 'study.field.area', value: intake.area },
    { labelKey: 'study.field.products', value: intake.products.join(', ') },
    { labelKey: 'study.field.customers', value: intake.customers },
    { labelKey: 'study.field.language', value: language?.nativeLabel ?? intake.language },
  ]
}

/**
 * "माझ्या व्यवसायाचा अभ्यास" (competitor features stage 19; Lite and Pro; owner's choice 2026-12-14). After a consent
 * screen that shows exactly what is sent, Synqora studies the shop's local market (competitors, demand, gaps, chances)
 * and the study is shown here, read-only. One study per India-time month. "लवकरच" until Synqora is live.
 */
export default async function StudyPage() {
  const [{ business, profile }, mode] = await Promise.all([requireOnboardedBusiness(), getModeState()])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const header = (
    <ReadyHeader
      t={t}
      title={t('study.title')}
      help={t('study.subtitle')}
      backHref="/dashboard/my-dukaan"
      backLabel={t(mode.mode === 'LITE' ? 'nav.lite.shop' : 'nav.myDukaan')}
    />
  )

  if (!studyAvailable()) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <p role="status" data-testid="study-off" className="flex items-start gap-2 rounded-2xl border border-border bg-card p-4 font-medium">
          <Clock aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
          {t('study.off')}
        </p>
      </div>
    )
  }

  const [data, offerings] = await Promise.all([getStudyPage(), listOfferings()])
  const state = studyState(data.latest)
  const built = buildStudyIntake(
    business,
    offerings.map((item) => item.name),
    'offline',
    profile?.preferred_language,
  )

  const askForm = !built.ok ? (
    <section data-testid="study-missing" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <h2 className="font-display text-lg font-bold">{t('study.missing.title')}</h2>
      <p className="text-sm text-muted-foreground">{t('study.missing.help')}</p>
      <div className="flex flex-col gap-2">
        {built.missing.map((detail) => (
          <Link
            key={detail}
            href={stepHref(detail === 'description' ? 'description' : 'address', 'study')}
            className={cn(buttonVariants({ variant: 'secondary' }), 'rounded-xl')}
          >
            {t(detail === 'description' ? 'study.missing.description' : 'study.missing.pincode')}
          </Link>
        ))}
      </div>
    </section>
  ) : (
    <StudyConsent rows={consentRows(built.intake)} />
  )

  const ready = data.ready
  const readyView = ready ? (
    <section className="flex flex-col gap-3">
      {ready.study ? (
        <StudyView t={t} study={ready.study} madeOn={t('study.ready.date', { date: formatLongDate(ready.finishedAt ?? ready.requestedAt, locale) })} />
      ) : (
        <p role="status" className="rounded-2xl border border-border bg-card p-4">
          {t('study.unreadable')}
        </p>
      )}
      <ForgetStudy id={ready.id} />
    </section>
  ) : null

  return (
    <div className="flex flex-col gap-5">
      {header}

      {state.kind === 'pending' && (
        <section role="status" data-testid="study-pending" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <p className="flex items-start gap-2 font-display text-lg font-bold">
            <Hourglass aria-hidden className="mt-1 size-5 shrink-0 text-primary" />
            {t('study.pending.title')}
          </p>
          <p className="text-sm text-muted-foreground">{t('study.pending.help')}</p>
          <Link href={STUDY_PATH} prefetch={false} className={cn(buttonVariants({ variant: 'secondary' }), 'rounded-xl')}>
            <RefreshCw aria-hidden className="size-4" />
            {t('study.refresh')}
          </Link>
        </section>
      )}

      {state.kind === 'used' && (
        <p role="status" data-testid="study-used" className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
          <span className="font-semibold">{t('study.month.used')}</span>
          <span className="text-sm text-muted-foreground">{t('study.month.next', { date: formatLongDate(state.nextAt, locale) })}</span>
        </p>
      )}

      {state.kind === 'failed' && (
        <p role="status" data-testid="study-failed" className="flex items-start gap-2 rounded-2xl bg-destructive-soft p-4 text-sm font-medium">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t('study.failed')}
        </p>
      )}

      {(state.kind === 'none' || state.kind === 'failed') && askForm}

      {readyView}

      {state.kind === 'ready' && canAskAgain(data.latest) && (
        <details className="rounded-2xl border border-border bg-card" data-testid="study-again">
          <summary className="flex min-h-12 cursor-pointer items-center px-4 font-semibold text-primary">{t('study.again')}</summary>
          <div className="p-2">{askForm}</div>
        </details>
      )}
    </div>
  )
}
