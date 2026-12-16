'use client'

import { CalendarCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { deleteContactAction, markVisitAction, optOutContactAction } from '@/app/dashboard/accounts/actions'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { useI18n } from '@/lib/i18n/provider'

/**
 * A customer's buttons. On "माझे ग्राहक" (competitor features stage 28) `visitedToday` is given: "आज आले" notes that
 * the customer came to the shop today, and is hidden once today's visit is noted. The Pro WhatsApp page leaves it out.
 */
export function ContactActions({
  contactId,
  optedOut,
  name,
  visitedToday,
}: {
  contactId: string
  optedOut: boolean
  /** The customer's name, for the "आज आले" button's spoken label. */
  name?: string
  visitedToday?: boolean
}) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const run = (action: (id: string) => Promise<{ ok: boolean }>, saved: string) =>
    startTransition(async () => {
      const result = await action(contactId)
      if (result.ok) {
        toast.success(saved)
        router.refresh()
      } else toast.error(t('errors.saveFailed'))
    })

  return (
    <div className="flex flex-wrap gap-2">
      {visitedToday === false && (
        <Button
          variant="secondary"
          onClick={() => run(markVisitAction, t('customers.visit.marked'))}
          disabled={pending}
          aria-label={name ? t('customers.visit.markFor', { name }) : undefined}
        >
          <CalendarCheck aria-hidden className="size-4" />
          {t('customers.visit.mark')}
        </Button>
      )}
      {!optedOut && (
        <Button variant="secondary" onClick={() => run(optOutContactAction, t('publishing.contacts.updated'))} disabled={pending}>
          {t('publishing.contacts.optOut')}
        </Button>
      )}
      <Button variant="ghost" className="text-destructive" onClick={() => run(deleteContactAction, t('publishing.contacts.updated'))} disabled={pending}>
        {t('publishing.contacts.delete')}
      </Button>
    </div>
  )
}
