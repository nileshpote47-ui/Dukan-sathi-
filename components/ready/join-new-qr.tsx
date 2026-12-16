'use client'

import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { renewJoinQrAction } from '@/app/dashboard/ready/join/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { trySend } from '@/lib/net/online'

/**
 * "नवीन QR बनवा" (competitor features stage 33): a new join page code for the shop, after asking once more, because
 * the old printed QR stops working at once. Only for a QR that went somewhere it should not.
 */
export function JoinNewQrButton() {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  function renew() {
    startTransition(async () => {
      setError(null)
      const sent = await trySend(() => renewJoinQrAction())
      if (!sent.sent) return setError(sent.offline ? 'offline.notSent' : 'errors.generic')
      if (!sent.value.ok) return setError(sent.value.error)
      toast.success(t('ready.join.newDone'))
      setConfirming(false)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-2">
      {confirming ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" size="lg" className="flex-1 rounded-2xl" loading={pending} onClick={renew} data-testid="join-new-confirm">
            {t('ready.join.newConfirm')}
          </Button>
          <Button variant="ghost" size="lg" className="flex-1 rounded-2xl" disabled={pending} onClick={() => setConfirming(false)}>
            {t('ready.join.newCancel')}
          </Button>
        </div>
      ) : (
        <Button variant="secondary" size="lg" className="w-full rounded-2xl" onClick={() => setConfirming(true)} data-testid="join-new">
          <RefreshCw aria-hidden className="size-5" />
          {t('ready.join.newButton')}
        </Button>
      )}
      <ActionError messageKey={error} />
    </div>
  )
}
