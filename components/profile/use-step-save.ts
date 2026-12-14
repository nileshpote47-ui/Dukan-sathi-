'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { z } from 'zod'
import { useI18n } from '@/lib/i18n/provider'
import { trySend } from '@/lib/net/online'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

/**
 * Saving one step of the profile journey: check in the browser first (the server checks again), save, then go to
 * the next screen. Field problems show under their field; anything else shows above the buttons. With no net (competitor
 * features stage 15) nothing is sent and the screen says so; the answers stay on the screen to send again.
 */
export function useStepSave() {
  const router = useRouter()
  const { t } = useI18n()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  /** False (and errors shown) when the values do not pass the step's own schema. */
  function check(schema: z.ZodType, values: unknown): boolean {
    const parsed = schema.safeParse(values)
    if (parsed.success) return true
    const failure = validationFailure(parsed.error)
    setFieldErrors(failure.ok ? {} : (failure.fieldErrors ?? {}))
    setError(null)
    return false
  }

  function save(action: () => Promise<ActionResult<unknown>>, nextHref: string) {
    setError(null)
    setFieldErrors({})
    startTransition(async () => {
      const outcome = await trySend(action)
      if (!outcome.sent) {
        setError(t(outcome.offline ? 'offline.notSent' : 'errors.generic'))
        return
      }
      const result = outcome.value
      if (result.ok) {
        router.push(nextHref)
        return
      }
      if (result.fieldErrors && Object.keys(result.fieldErrors).length) setFieldErrors(result.fieldErrors)
      else setError(t(result.error))
    })
  }

  /** Go on without saving (the step was already saved, e.g. a photo). */
  function go(href: string) {
    startTransition(() => router.push(href))
  }

  return { pending, error, setError, fieldErrors, check, save, go }
}
