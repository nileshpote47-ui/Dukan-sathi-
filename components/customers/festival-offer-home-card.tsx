import 'server-only'
import { ArrowRight, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { exampleGroupFor } from '@/lib/config/category-examples'
import { FESTIVAL_OFFER_PATH } from '@/lib/config/customers'
import { festivalsForOffer, festivalWhen } from '@/lib/customers/festival-offer'
import { festivalToday } from '@/lib/customers/festival-today'
import type { MessageKey, Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

/**
 * "सणाची ऑफर" on Lite and Pro Home (competitor features stage 5): shown only from FESTIVAL_OFFER_DAYS_BEFORE days
 * before a festival of the shop's group until the festival day, for the nearest one. No database read.
 */
export function FestivalOfferHomeCard({ t, category }: { t: Translate; category: string | null | undefined }) {
  const near = festivalsForOffer(festivalToday(), exampleGroupFor(category))[0]
  if (!near) return null
  return (
    <section aria-labelledby="fest-offer-home-title" className="flex flex-col gap-3 rounded-3xl border border-accent/50 bg-accent-soft p-4 shadow-card">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
          <Sparkles className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="fest-offer-home-title" className="font-display text-lg leading-snug font-bold">
            {t('festOffer.home.title')}
          </h2>
          <p className="mt-1 text-sm font-semibold">
            {t('festOffer.home.when', { festival: t(`festival.${near.slug}` as MessageKey), when: festivalWhen(near, t) })}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{t('festOffer.home.help')}</p>
        </div>
      </div>
      <Link href={`${FESTIVAL_OFFER_PATH}?f=${near.slug}`} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
        {t('festOffer.home.cta')}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </section>
  )
}
