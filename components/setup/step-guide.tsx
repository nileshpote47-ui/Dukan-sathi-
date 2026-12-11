import { CalendarCheck, Clock, LifeBuoy, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { SETUP_GUIDES_CHECKED_ON, type SetupStep } from '@/lib/config/setup'
import type { MessageKey, Translate } from '@/lib/i18n'
import { SETUP_GUIDES, guideKey } from '@/lib/setup/guides'
import { formatDate } from '@/lib/utils/datetime'

/** Shows another app's English button ("Next") as a small key, so the owner can spot it on their phone. */
function GuideText({ text }: { text: string }) {
  const parts = text.split(/"([^"]+)"/)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          <span key={i} lang="en" className="mx-0.5 inline-block rounded-md border border-border bg-muted px-1.5 py-px font-semibold whitespace-nowrap text-foreground">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  )
}

/**
 * The written guide of one step (master prompt 9–10): one action per line with an icon, then what happens next,
 * how long it usually takes, the date it was checked and "अडकलात? मदत घ्या". Free and unlimited.
 */
export function StepGuide({ step, t, locale }: { step: SetupStep; t: Translate; locale: string }) {
  const icons = SETUP_GUIDES[step]
  return (
    <section aria-labelledby={`guide-${step}`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
      <h2 id={`guide-${step}`} className="font-display text-lg font-bold">
        {t('setup.guide.title')}
      </h2>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock aria-hidden className="size-4 shrink-0" />
        {t(`setup.guide.${step}.before` as MessageKey)}
      </p>
      <ol className="flex flex-col gap-2">
        {icons.map((Icon, i) => (
          <li key={i} className="flex items-start gap-3 rounded-2xl bg-muted/50 p-3">
            <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-card">
              <Icon className="size-5" />
            </span>
            <p className="min-w-0 flex-1 pt-1.5 text-base leading-relaxed">
              <span className="font-bold text-primary">{i + 1}. </span>
              <GuideText text={t(guideKey(step, i + 1))} />
            </p>
          </li>
        ))}
      </ol>
      <p className="flex items-start gap-2 rounded-2xl bg-success-soft p-3 text-base text-success">
        <Sparkles aria-hidden className="mt-0.5 size-5 shrink-0" />
        {t(`setup.guide.${step}.next` as MessageKey)}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <CalendarCheck aria-hidden className="size-4" />
          {t('setup.guide.checkedOn', { date: formatDate(`${SETUP_GUIDES_CHECKED_ON}T06:30:00Z`, locale) })}
        </span>
        <Link href="/dashboard/help" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary hover:underline">
          <LifeBuoy aria-hidden className="size-4" />
          {t('setup.guide.stuck')}
        </Link>
      </div>
    </section>
  )
}
