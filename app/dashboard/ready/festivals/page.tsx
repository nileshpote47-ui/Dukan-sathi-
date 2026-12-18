import type { Metadata } from 'next'
import { FestivalPosterMaker, type PosterChoice } from '@/components/ready/festival-poster-maker'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { exampleGroupFor } from '@/lib/config/category-examples'
import { FESTIVAL_POSTER_FIRST } from '@/lib/config/festival-posters'
import { isMaharashtra } from '@/lib/config/greetings'
import { festivalsForOffer } from '@/lib/customers/festival-offer'
import { festivalToday } from '@/lib/customers/festival-today'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { footerLine } from '@/lib/ready/facts'
import { posterOccasions } from '@/lib/ready/festival-posters'
import { greetingTexts, occasionLabel } from '@/lib/ready/greeting'
import { formatDayKey, intlLocale } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Festival posters' }

const FESTIVAL_OFFER_PATH = '/dashboard/customers/festival'

/**
 * "सणांचे पोस्टर" (competitor features stage 25; Lite and Pro, every plan): every festival and special day of the next
 * year with its ready design, soonest first. Words are the owner-approved greetings in the shop's post language; the
 * shop's name, phone/place and logo go in the footer. `?o=festival-diwali` opens one occasion (unknown ids are ignored).
 */
export default async function FestivalPostersPage({ searchParams }: PageProps<'/dashboard/ready/festivals'>) {
  const [{ business, profile }, { o }] = await Promise.all([requireOnboardedBusiness(), searchParams])
  const brand = await getReadyBrand()
  const uiLanguage = profile?.preferred_language
  const t = getTranslator(uiLanguage)
  const language = pictureLanguage(business, profile)
  const pt = getTranslator(language)
  const today = festivalToday()
  const occasions = posterOccasions(today, isMaharashtra(business.state))
  const nearOffers = new Set(festivalsForOffer(today, exampleGroupFor(business.business_category)).map((f) => f.slug))
  const locale = intlLocale(uiLanguage)

  const choices: PosterChoice[] = occasions.map((item) => ({
    id: item.id,
    label: occasionLabel(item.occasion, t),
    dateLabel: formatDayKey(item.date, locale),
    when: item.daysLeft === 0 ? t('festOffer.today') : t('festOffer.daysLeft', { n: item.daysLeft }),
    ...greetingTexts(item.occasion, pt),
    art: item.art,
    offerHref: item.occasion.kind === 'festival' && nearOffers.has(item.occasion.slug) ? `${FESTIVAL_OFFER_PATH}?f=${item.occasion.slug}` : null,
  }))
  const asked = typeof o === 'string' ? choices.find((c) => c.id === o) : undefined

  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.fest.title')} help={t('ready.fest.help')} tool="festivals" />
      {choices.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-4 text-muted-foreground" data-testid="poster-none">
          {t('ready.fest.none')}
        </p>
      ) : (
        <FestivalPosterMaker
          choices={choices}
          initialId={asked?.id ?? choices[0].id}
          first={FESTIVAL_POSTER_FIRST}
          shopName={business.business_name}
          footerLine={footerLine(business, pt, language)}
          brand={brand}
        />
      )}
    </div>
  )
}
