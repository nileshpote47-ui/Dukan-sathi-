import { ArrowRight, Sparkles } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { GreetingMaker, type GreetingOption } from '@/components/ready/greeting-maker'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { isMaharashtra, MORNING_LINE_COUNT } from '@/lib/config/greetings'
import { readyToolPath } from '@/lib/config/ready'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { footerLine } from '@/lib/ready/facts'
import { greetingTexts, morningFor, occasionId, occasionLabel, specialOccasionsOn, upcomingOccasions } from '@/lib/ready/greeting'
import { formatDayKey, intlLocale, istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Greetings' }

/**
 * "आजच्या शुभेच्छा" (competitor features stage 2): today's festival or special day, the good-morning line of the day,
 * and festivals coming soon. Owner-approved lines only (greet.*); the shop's name and phone go in the footer.
 */
export default async function GreetingPage() {
  const { business, profile } = await requireOnboardedBusiness()
  const brand = await getReadyBrand()
  const uiLanguage = profile?.preferred_language
  const t = getTranslator(uiLanguage)
  const language = pictureLanguage(business, profile)
  const pt = getTranslator(language)
  const today = istDateKey(new Date())
  const maharashtra = isMaharashtra(business.state)

  const option = (date: string | null, occasion: Parameters<typeof greetingTexts>[0]): GreetingOption => ({
    id: occasionId(occasion),
    label: occasionLabel(occasion, t),
    dateLabel: date ? formatDayKey(date, intlLocale(uiLanguage)) : null,
    ...greetingTexts(occasion, pt),
  })
  const specials = [
    ...specialOccasionsOn(today, maharashtra).map((o) => option(null, o)),
    ...upcomingOccasions(today, maharashtra).map(({ date, occasion }) => option(date, occasion)),
  ]
  const todaysMorning = morningFor(today)

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.greet.title')} help={t('ready.greet.help')} tool="greeting" />
      <GreetingMaker
        specials={specials}
        morning={{
          label: t('greet.morning.title'),
          title: pt('greet.morning.title'),
          lines: Array.from({ length: MORNING_LINE_COUNT }, (_, i) => pt(`greet.morning.${i + 1}` as MessageKey)),
          start: todaysMorning.kind === 'morning' ? todaysMorning.n - 1 : 0,
        }}
        shopName={business.business_name}
        footerLine={footerLine(business, pt, language)}
        brand={brand}
      />
      <Link
        href={readyToolPath('festivals')}
        data-testid="greeting-library-link"
        className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card p-3 font-semibold text-primary shadow-card hover:border-primary"
      >
        <Sparkles aria-hidden className="size-5 shrink-0" />
        <span className="flex-1">{t('ready.greet.library')}</span>
        <ArrowRight aria-hidden className="size-5 shrink-0" />
      </Link>
    </div>
  )
}
