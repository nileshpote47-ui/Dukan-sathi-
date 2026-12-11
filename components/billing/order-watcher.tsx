'use client'

import { CheckCircle2, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

const POLL_MS = 3000
const MAX_POLLS = 20

/**
 * After a verified one-time payment, waits for the provider's webhook by re-reading SERVER state (router.refresh),
 * never by trusting the browser. `done` is computed by the server page from saved rows.
 */
export function OrderWatcher({ done, waiting, finished, slow }: { done: boolean; waiting: string; finished: string; slow: string }) {
  const router = useRouter()
  const [polls, setPolls] = useState(0)

  useEffect(() => {
    if (done || polls >= MAX_POLLS) return
    const timer = setTimeout(() => {
      setPolls((n) => n + 1)
      router.refresh()
    }, POLL_MS)
    return () => clearTimeout(timer)
  }, [done, polls, router])

  if (done) {
    return (
      <p role="status" className="flex items-center gap-2 rounded-2xl bg-success-soft p-3 text-base font-medium text-success">
        <CheckCircle2 aria-hidden className="size-5 shrink-0" />
        {finished}
      </p>
    )
  }
  return (
    <p role="status" className="flex items-center gap-2 rounded-2xl bg-muted p-3 text-base font-medium">
      {polls < MAX_POLLS && <Loader2 aria-hidden className="size-5 shrink-0 animate-spin" />}
      {polls < MAX_POLLS ? waiting : slow}
    </p>
  )
}
