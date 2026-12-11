import 'server-only'
import { Check, Info, Sparkles, UserRound } from 'lucide-react'
import { formatPrice } from '@/lib/billing/format'
import { AUTOMATIC_SETUP_PREVIEW_PRICES } from '@/lib/config/setup'
import type { MessageKey, Translate } from '@/lib/i18n'
import { ChooseManualButton } from './setup-buttons'

const AUTOMATIC_GETS: MessageKey[] = ['setup.choice.auto.get1', 'setup.choice.auto.get2', 'setup.choice.auto.get3', 'setup.choice.auto.get4', 'setup.choice.auto.get5']
const MANUAL_GETS: MessageKey[] = ['setup.choice.manual.get1', 'setup.choice.manual.get2', 'setup.choice.manual.get3']

function Ticks({ items, t }: { items: MessageKey[]; t: Translate }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((key) => (
        <li key={key} className="flex items-start gap-2 text-base">
          <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
          {t(key)}
        </li>
      ))}
    </ul>
  )
}

/**
 * "सेटअप कसा करायचा?" (master prompt 7C, decision 11): two honest cards, nothing pre-selected, one button each.
 * Automatic needs the Lite payment (Stage E), so it says "लवकरच" until then; Manual works now.
 */
export function SetupChoice({ t, locale }: { t: Translate; locale: string }) {
  const fee = formatPrice(AUTOMATIC_SETUP_PREVIEW_PRICES.setupFeeInr * 100, 'INR', locale)
  const yearly = formatPrice(AUTOMATIC_SETUP_PREVIEW_PRICES.yearlyInr * 100, 'INR', locale)
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="choice-auto" className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-start gap-3">
          <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
            <Sparkles className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="choice-auto" className="font-display text-xl leading-snug font-bold">
              {t('setup.choice.auto.title')}
            </h2>
            <p className="mt-1 font-display text-lg font-bold text-primary">{t('setup.choice.auto.price', { fee })}</p>
          </div>
        </div>
        <Ticks items={AUTOMATIC_GETS} t={t} />
        <div className="rounded-2xl bg-muted/60 p-3">
          <p className="text-sm font-semibold">{t('setup.choice.auto.youDo')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('setup.choice.auto.youDoList')}</p>
        </div>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t('setup.choice.auto.yearTwo', { yearly })}
        </p>
        <div className="mt-auto flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border px-4 text-lg font-semibold text-muted-foreground">
          {t('setup.choice.auto.soon')}
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-ink">{t('common.comingSoon')}</span>
        </div>
        <p className="-mt-2 text-center text-sm text-muted-foreground">{t('setup.choice.automaticSoon')}</p>
      </section>

      <section aria-labelledby="choice-manual" className="flex flex-col gap-4 rounded-3xl border-2 border-primary/30 bg-card p-4 shadow-card">
        <div className="flex items-start gap-3">
          <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <UserRound className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="choice-manual" className="font-display text-xl leading-snug font-bold">
              {t('setup.choice.manual.title')}
            </h2>
            <p className="mt-1 font-display text-lg font-bold text-primary">{t('setup.choice.manual.price')}</p>
          </div>
        </div>
        <Ticks items={MANUAL_GETS} t={t} />
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t('setup.choice.manual.note')}
        </p>
        <div className="mt-auto">
          <ChooseManualButton label={t('setup.choice.manual.choose')} />
        </div>
      </section>
    </div>
  )
}
