'use client'

import { Gift } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { startTrial } from '@/app/dashboard/billing/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'

/**
 * "7 दिवस मोफत वापरून पाहा" (competitor feature list, stage 1). One confirm that says plainly: no card, no money
 * taken, back to Free after the trial. The database decides whether the trial is allowed.
 */
export function StartTrialButton({ planSlug, planName, days, priceLabel }: { planSlug: string; planName: string; days: number; priceLabel: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  const confirm = () =>
    startTransition(async () => {
      const result = await startTrial(planSlug)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setOpen(false)
      toast.success(t('billing.trial.started'))
      router.refresh()
    })

  return (
    <>
      <Button variant="secondary" size="lg" className="w-full rounded-2xl" onClick={() => { setError(null); setOpen(true) }}>
        <Gift aria-hidden className="size-5" />
        {t('billing.trial.button', { n: days })}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        title={t('billing.trial.confirmTitle', { plan: planName, n: days })}
        description={t('billing.trial.confirmBody', { plan: planName, n: days, price: priceLabel })}
        confirmLabel={t('billing.trial.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('common.close')}
        pending={pending}
        tone="primary"
      >
        <ActionError messageKey={error} />
      </ConfirmDialog>
    </>
  )
}
