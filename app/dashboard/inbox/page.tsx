import { Clock, MessageCircle, MessagesSquare, Zap } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/layout/page-header'
import { Card } from '@/components/ui/card'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { proOnly } from '@/components/modes/pro-gate'

export const metadata: Metadata = { title: 'Inbox' }

/** Inbox (dashboard redesign, 2026-12-06): not built yet, so it says so plainly. No fake messages. Opened from My Dukaan
 * ("Coming soon"); it becomes a bottom tab again once built (owner's decision 2026-12-11). */
export default async function InboxPage() {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const { profile } = await requireOnboardedBusiness()
  const t = getTranslator(profile?.preferred_language)
  const points: { icon: typeof Clock; key: MessageKey }[] = [
    { icon: MessagesSquare, key: 'inbox.soon.comments' },
    { icon: MessageCircle, key: 'inbox.soon.messages' },
    { icon: Zap, key: 'inbox.soon.autoReply' },
  ]
  return (
    <>
      <PageHeader title={t('nav.inbox')} />
      <Card className="flex flex-col gap-4">
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-foreground">
          <Clock aria-hidden className="size-4" />
          {t('common.comingSoon')}
        </span>
        <p className="text-muted-foreground">{t('inbox.soon.body')}</p>
        <ul className="flex flex-col gap-3">
          {points.map(({ icon: Icon, key }) => (
            <li key={key} className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Icon aria-hidden className="size-5" />
              </span>
              {t(key)}
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
