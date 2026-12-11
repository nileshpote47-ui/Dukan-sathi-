'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '@/lib/i18n/provider'

/** One prepared answer, ready to copy into another app (Google, Facebook, Instagram). */
export function CopyField({ label, value, note }: { label: string; value: string; note?: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the text stays on screen to copy by hand.
    }
  }
  return (
    <li className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-base break-words whitespace-pre-line select-all">{value}</p>
        {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      </div>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-input px-3 text-sm font-semibold transition hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-ring"
      >
        {copied ? <Check aria-hidden className="size-4 text-success" /> : <Copy aria-hidden className="size-4" />}
        <span aria-live="polite">{copied ? t('ai.copied') : t('setup.copy.button')}</span>
        <span className="sr-only">: {label}</span>
      </button>
    </li>
  )
}
