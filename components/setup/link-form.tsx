'use client'

import { Link2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { useI18n } from '@/lib/i18n/provider'
import type { MessageKey } from '@/lib/i18n'
import { saveGoogleLinkAction, saveReviewLinkAction } from '@/app/dashboard/setup/actions'

const ACTIONS = { google: saveGoogleLinkAction, review: saveReviewLinkAction } as const

/** Paste the shop's Google link (Maps link or review link). Checked on the server: only Google's own links count. */
export function LinkForm({ kind, initial, label, hint, saved }: { kind: keyof typeof ACTIONS; initial: string; label: string; hint: string; saved: MessageKey }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [link, setLink] = useState(initial)
  const [error, setError] = useState<string | undefined>()
  const [pending, start] = useTransition()

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(undefined)
    start(async () => {
      const result = await ACTIONS[kind]({ link })
      if (result.ok) {
        toast.success(t(saved))
        router.refresh()
      } else if (result.fieldErrors?.link) setError(result.fieldErrors.link)
      else toast.error(t(result.error))
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <FormField label={label} hint={hint} error={error}>
        <Input type="url" inputMode="url" autoComplete="off" spellCheck={false} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" maxLength={300} />
      </FormField>
      <Button type="submit" size="lg" fullWidth className="rounded-2xl" loading={pending} disabled={!link.trim()}>
        <Link2 aria-hidden className="size-5" />
        {t('setup.link.save')}
      </Button>
    </form>
  )
}
