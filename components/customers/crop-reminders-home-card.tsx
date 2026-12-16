import 'server-only'
import { ArrowRight, Sprout } from 'lucide-react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { CROPS_PATH } from '@/lib/config/crops'
import { getDueCropReminders } from '@/lib/data/crops'
import type { Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

/** Names shown on the card; the rest are counted ("आणि अजून 2"). */
const NAMES_SHOWN = 3

/**
 * "आज शेतकऱ्यांना पिकाचा reminder" on Lite and Pro Home (competitor features stage 29). Shown only when a reminder
 * from the shop's own plan is due (today or up to CROP_REMINDER_LATE_DAYS days late) for a customer who still wants
 * messages. Nothing is sent by the app; the button opens the crops page.
 */
export async function CropRemindersHomeCard({ t }: { t: Translate }) {
  const due = await getDueCropReminders()
  if (due.length === 0) return null
  const people = [...new Set(due.map((r) => r.name ?? r.phone))]
  const names = people.slice(0, NAMES_SHOWN).join(', ')
  const more = people.length - NAMES_SHOWN
  return (
    <section aria-labelledby="crop-home-title" className="flex flex-col gap-3 rounded-3xl border border-accent/50 bg-accent-soft p-4 shadow-card" data-testid="crop-home-card">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
          <Sprout className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="crop-home-title" className="font-display text-lg leading-snug font-bold">
            {t('crops.home.title')}
          </h2>
          <p className="mt-1 text-sm">{t('crops.home.body', { n: due.length, names: more > 0 ? t('crops.home.more', { names, n: more }) : names })}</p>
        </div>
      </div>
      <Link href={CROPS_PATH} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
        {t('crops.home.send')}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </section>
  )
}
