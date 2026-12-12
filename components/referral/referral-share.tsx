'use client'

import { Check, Copy, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

/** The shop's link, sent on WhatsApp (the owner picks who) or copied. Nothing is sent by the app. */
export function ReferralShare({ link, shareText }: { link: string; shareText: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the link stays on screen to copy by hand.
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-xl border border-border bg-background p-3 text-sm break-all select-all">{link}</p>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: 'accent', size: 'xl' }), 'w-full rounded-2xl')}
      >
        <MessageCircle aria-hidden className="size-5" />
        {t('refer.shareWhatsApp')}
      </a>
      <button type="button" onClick={copy} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
        {copied ? <Check aria-hidden className="size-5 text-success" /> : <Copy aria-hidden className="size-5" />}
        <span aria-live="polite">{copied ? t('ai.copied') : t('refer.copyLink')}</span>
      </button>
    </div>
  )
}
