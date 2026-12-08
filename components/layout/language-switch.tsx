'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { LANGUAGES, type LanguageCode } from '@/lib/config/languages'
import { setVisitorLanguageAction } from '@/lib/i18n/visitor-actions'
import { cn } from '@/lib/utils/cn'

/** English / मराठी / हिन्दी switch for the public pages; the choice is kept in a cookie for a year. */
export function LanguageSwitch({ current, label, className }: { current: LanguageCode; label: string; className?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function choose(code: LanguageCode) {
    if (code === current) return
    startTransition(async () => {
      await setVisitorLanguageAction(code)
      router.refresh()
    })
  }

  return (
    <div role="group" aria-label={label} className={cn('flex items-center gap-1 rounded-full border border-border p-1', pending && 'opacity-60', className)}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={l.code === current}
          onClick={() => choose(l.code)}
          className={cn(
            'inline-flex min-h-11 items-center rounded-full px-3 text-sm transition focus-visible:outline-2 focus-visible:outline-ring',
            l.code === current ? 'bg-primary gradient-primary font-medium text-primary-foreground shadow-primary' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {l.nativeLabel}
        </button>
      ))}
    </div>
  )
}
