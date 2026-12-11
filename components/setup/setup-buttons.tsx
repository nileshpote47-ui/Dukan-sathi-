'use client'

import { ArrowRight, Check, Clock, PartyPopper, RotateCcw, SkipForward } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { SetupStep } from '@/lib/config/setup'
import { useI18n } from '@/lib/i18n/provider'
import { formatDate, intlLocale } from '@/lib/utils/datetime'
import type { ActionResult } from '@/lib/validation/result'
import { chooseManualAction, finishSetupAction, googleSubmittedAction, setLaterAction } from '@/app/dashboard/setup/actions'

/** Runs one setup action on a tap, then refreshes the page from saved state (statuses are computed on the server). */
function useSetupAction() {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [pending, start] = useTransition()
  const run = <T,>(action: () => Promise<ActionResult<T>>, after?: (data: T | undefined) => void) =>
    start(async () => {
      const result = await action()
      if (!result.ok) {
        toast.error(t(result.error))
        return
      }
      if (after) after(result.data)
      else router.refresh()
    })
  return { pending, run }
}

/** "मॅन्युअल सेटअप" card's one button. */
export function ChooseManualButton({ label }: { label: string }) {
  const { pending, run } = useSetupAction()
  return (
    <Button size="xl" fullWidth className="rounded-2xl" loading={pending} onClick={() => run(chooseManualAction)}>
      {label}
      <ArrowRight aria-hidden className="size-5" />
    </Button>
  )
}

/** "नंतर करतो" on a step, or "आता करतो" to take it back. Later never counts as done. */
export function LaterButton({ step, later }: { step: SetupStep; later: boolean }) {
  const { t } = useI18n()
  const { pending, run } = useSetupAction()
  return (
    <Button variant="ghost" loading={pending} onClick={() => run(() => setLaterAction({ step, later: !later }))}>
      {later ? <RotateCcw aria-hidden className="size-4" /> : <SkipForward aria-hidden className="size-4" />}
      {t(later ? 'setup.later.undo' : 'setup.later.do')}
    </Button>
  )
}

/** "मी Google ला तपासायला पाठवलं" — shows "Google तपासत आहे" until the Maps link is given. */
export function GoogleSubmittedButton({ submitted }: { submitted: boolean }) {
  const { t } = useI18n()
  const { pending, run } = useSetupAction()
  return submitted ? (
    <Button variant="ghost" loading={pending} onClick={() => run(() => googleSubmittedAction(false))}>
      <RotateCcw aria-hidden className="size-4" />
      {t('setup.google.notSent')}
    </Button>
  ) : (
    <Button variant="secondary" size="lg" fullWidth className="rounded-2xl" loading={pending} onClick={() => run(() => googleSubmittedAction(true))}>
      <Clock aria-hidden className="size-5" />
      {t('setup.google.sent')}
    </Button>
  )
}

/** "सगळं तयार!" → "Pro सुरू करा": checked again on the server, then the owner lands on Pro's home. */
export function FinishSetupButton() {
  const { t, locale } = useI18n()
  const router = useRouter()
  const toast = useToast()
  const [done, setDone] = useState(false)
  const { pending, run } = useSetupAction()
  return (
    <Button
      variant="accent"
      size="xl"
      fullWidth
      className="rounded-2xl"
      loading={pending}
      disabled={done}
      onClick={() =>
        run(finishSetupAction, (data) => {
          setDone(true)
          // The free Starter month (Stage E) was given by the server just now.
          if (data?.freeMonthEndsAt) toast.success(t('setup.finish.freeMonthStarted', { date: formatDate(data.freeMonthEndsAt, intlLocale(locale)) }))
          router.push('/dashboard')
          router.refresh()
        })
      }
    >
      {done ? <Check aria-hidden className="size-5" /> : <PartyPopper aria-hidden className="size-5" />}
      {t('setup.finish.goPro')}
    </Button>
  )
}
