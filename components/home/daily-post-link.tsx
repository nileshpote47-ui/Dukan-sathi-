import 'server-only'
import { BellRing } from 'lucide-react'
import Link from 'next/link'
import type { Translate } from '@/lib/i18n'
import { pushPublicKey } from '@/services/push/service'

/**
 * "रोज पोस्टची आठवण हवी?" under today's post on Lite and Pro Home (competitor features stage 9). Shown only while
 * the owner has not picked a time and phone notifications can work; it opens the choice in Settings.
 */
export function DailyPostLink({ t, hour }: { t: Translate; hour: number | null | undefined }) {
  if (hour != null || !pushPublicKey()) return null
  return (
    <Link
      href="/dashboard/settings#daily-post"
      data-testid="daily-post-link"
      className="flex min-h-11 items-center gap-2 border-t border-border px-4 py-2 text-sm font-semibold text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
    >
      <BellRing aria-hidden className="size-4 shrink-0" />
      {t('daily.homeLink')}
    </Link>
  )
}
