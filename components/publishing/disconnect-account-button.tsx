'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { disconnectAccountAction } from '@/app/dashboard/accounts/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'

export function DisconnectAccountButton({ accountId, name, meta }: { accountId: string; name: string; meta: boolean }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  const confirm = () =>
    startTransition(async () => {
      const result = await disconnectAccountAction(accountId)
      if (!result.ok) return setError(result.error)
      setOpen(false)
      toast.success(t('publishing.accounts.disconnected'))
      router.refresh()
    })

  return (
    <>
      <Button variant="secondary" className="text-destructive" onClick={() => { setError(null); setOpen(true) }}>
        {t('publishing.accounts.disconnect')}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        title={t('publishing.accounts.disconnectTitle', { name })}
        description={t('publishing.accounts.disconnectBody')}
        confirmLabel={t('publishing.accounts.disconnect')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('common.close')}
        pending={pending}
      >
        {meta && <p className="text-sm text-muted-foreground">{t('publishing.accounts.disconnectMetaNote')}</p>}
        <ActionError messageKey={error} />
      </ConfirmDialog>
    </>
  )
}
