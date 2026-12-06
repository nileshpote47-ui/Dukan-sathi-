'use client'

import { Pencil, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { quickCreateWithAI } from '@/app/dashboard/content/ai-actions'
import { buttonVariants } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import type { QuickCreateType } from '@/lib/config/content'
import type { LanguageCode } from '@/lib/config/languages'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

/**
 * Today's idea on Home: "Make it" writes the post with AI (one tap = one AI post; nothing runs on its own),
 * "Edit" opens Create with the idea's sentence filled in so the owner can change it first.
 */
export function IdeaActions({
  brief,
  type,
  language,
  aiReady,
  outOfUses,
}: {
  brief: string
  type: QuickCreateType
  language: LanguageCode
  aiReady: boolean
  outOfUses: boolean
}) {
  const { t } = useI18n()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<{ key: MessageKey; draftId?: string } | null>(null)
  const editHref = `/dashboard/create?${new URLSearchParams({ brief, as: type }).toString()}`

  const make = () =>
    startTransition(async () => {
      setError(null)
      const result = await quickCreateWithAI({ brief, content_type: type, language })
      if (!result.ok) return setError({ key: result.error })
      const { id, aiError } = result.data!
      if (aiError) return setError({ key: aiError, draftId: id })
      router.push(`/dashboard/content/${id}?created=1`)
    })

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-xl bg-destructive-soft px-3 py-2 text-sm text-destructive">
          {t(error.key)}{' '}
          {error.draftId && (
            <Link href={`/dashboard/content/${error.draftId}`} className="font-semibold underline underline-offset-2">
              {t('composer.openDraft')}
            </Link>
          )}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={make}
          disabled={!aiReady || outOfUses || pending}
          className={cn(buttonVariants({ variant: 'accent', size: 'lg' }), 'w-full rounded-2xl disabled:opacity-60')}
        >
          {pending ? <Spinner className="size-5" /> : <Sparkles aria-hidden className="size-5" />}
          {pending ? t('composer.making') : t('home.makeIt')}
        </button>
        <Link href={editHref} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
          <Pencil aria-hidden className="size-5" />
          {t('common.edit')}
        </Link>
      </div>
    </div>
  )
}
