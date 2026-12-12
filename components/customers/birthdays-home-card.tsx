import 'server-only'
import { ArrowRight, Cake } from 'lucide-react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { BIRTHDAYS_PATH } from '@/lib/config/customers'
import { getTodaysBirthdays } from '@/lib/data/customers'
import type { Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

/** Names shown on the card; the rest are counted ("आणि अजून 2"). */
const NAMES_SHOWN = 3

/**
 * "आज ग्राहकाचा वाढदिवस" on Lite and Pro Home (competitor features stage 4, owner's decision 2026-12-12: on the day
 * only). Shown only when a customer who still wants messages has a birthday today (India time).
 */
export async function BirthdaysHomeCard({ t }: { t: Translate }) {
  const today = await getTodaysBirthdays()
  if (today.length === 0) return null
  const names = today.slice(0, NAMES_SHOWN).map((c) => c.name).join(', ')
  const more = today.length - NAMES_SHOWN
  return (
    <section aria-labelledby="bday-home-title" className="flex flex-col gap-3 rounded-3xl border border-accent/50 bg-accent-soft p-4 shadow-card">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
          <Cake className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="bday-home-title" className="font-display text-lg leading-snug font-bold">
            {t('customers.bday.home.title')}
          </h2>
          <p className="mt-1 text-sm">{more > 0 ? t('customers.bday.home.more', { names, n: more }) : names}</p>
        </div>
      </div>
      <Link href={BIRTHDAYS_PATH} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
        {t('customers.bday.home.send')}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </section>
  )
}
