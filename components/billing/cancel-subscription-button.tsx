'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { cancelSubscription } from '@/app/dashboard/billing/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'

/** Cancel at the end of the current period (paid access continues until then). */
export function CancelSubscriptionButton({ until }: { until: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  const confirm = () =>
    startTransition(async () => {
      const result = await cancelSubscription()
      if (!result.ok) {
        setError(result.error)
        return
      }
      setOpen(false)
      toast.success(t('billing.cancelRequested'))
      router.refresh()
    })

  return (
    <>
      <Button variant="secondary" onClick={() => { setError(null); setOpen(true) }} className="text-destructive">
        {t('billing.cancel')}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        title={t('billing.cancelTitle')}
        description={t('billing.cancelBody', { date: until })}
        confirmLabel={t('billing.confirmCancel')}
        cancelLabel={t('billing.keepPlan')}
        closeLabel={t('common.close')}
        pending={pending}
      >
        <ActionError messageKey={error} />
      </ConfirmDialog>
    </>
  )
}
