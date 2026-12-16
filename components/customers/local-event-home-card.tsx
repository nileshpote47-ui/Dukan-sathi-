import 'server-only'
import { ArrowRight, Flag } from 'lucide-react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { LOCAL_EVENTS_PATH } from '@/lib/config/local-events'
import { eventsForOffer, eventWhen } from '@/lib/customers/local-events'
import { listLocalEvents } from '@/lib/data/local-events'
import type { Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { istDateKey } from '@/lib/utils/datetime'

/**
 * "जत्रेची ऑफर" on Lite and Pro Home (competitor features stage 32): shown only from FESTIVAL_OFFER_DAYS_BEFORE days
 * before one of the shop's own noted fairs or festivals until its last day, for the nearest one. Nothing is sent.
 */
export async function LocalEventOfferHomeCard({ t }: { t: Translate }) {
  const near = eventsForOffer(await listLocalEvents(), istDateKey(new Date()))[0]
  if (!near) return null
  return (
    <section aria-labelledby="jatra-home-title" className="flex flex-col gap-3 rounded-3xl border border-accent/50 bg-accent-soft p-4 shadow-card" data-testid="jatra-home-card">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
          <Flag className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="jatra-home-title" className="font-display text-lg leading-snug font-bold">
            {t('jatra.home.title')}
          </h2>
          <p className="mt-1 text-sm font-semibold break-words">{t('festOffer.home.when', { festival: near.name, when: eventWhen(near, t) })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('festOffer.home.help')}</p>
        </div>
      </div>
      <Link href={`${LOCAL_EVENTS_PATH}?e=${near.id}`} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
        {t('festOffer.home.cta')}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </section>
  )
}
