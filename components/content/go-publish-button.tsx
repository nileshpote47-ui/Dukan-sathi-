'use client'

import { Send } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { setContentStatus } from '@/app/dashboard/content/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button, buttonVariants } from '@/components/ui/button'
import type { MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

/**
 * "लोकांना दाखवा" for a finished reel or carousel (competitor features stage 34): opens the publish page. A draft is
 * first marked ready on the owner's tap (DRAFT → READY, the same rule as the status buttons and the publish sheet),
 * so the owner never lands on "mark it ready first". The publish page still asks them to check and confirm the post.
 * With `refresh`, the owner is already on the publish page: it just shows the form after the status change.
 */
export function GoPublishButton({
  contentId,
  status,
  label,
  refresh = false,
  className,
}: {
  contentId: string
  status: string
  label: string
  refresh?: boolean
  className?: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<MessageKey | null>(null)
  const href = `/dashboard/content/${contentId}/publish`
  const classes = cn(buttonVariants({ variant: 'accent', size: 'xl', fullWidth: true }), 'rounded-2xl', className)

  if (status !== 'DRAFT') {
    return (
      <Link href={href} className={classes}>
        <Send aria-hidden className="size-5" />
        {label}
      </Link>
    )
  }

  const go = () =>
    startTransition(async () => {
      setError(null)
      try {
        const result = await setContentStatus({ id: contentId, to: 'READY' })
        if (!result.ok) return setError(result.error)
      } catch {
        return setError('errors.saveFailed')
      }
      if (refresh) router.refresh()
      else router.push(href)
    })

  return (
    <div className="flex flex-col gap-2">
      <ActionError messageKey={error} />
      <Button type="button" variant="accent" size="xl" fullWidth className={cn('rounded-2xl', className)} onClick={go} loading={pending}>
        {!pending && <Send aria-hidden className="size-5" />}
        {label}
      </Button>
    </div>
  )
}
