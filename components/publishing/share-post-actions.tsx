'use client'

import { Check, Copy, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/provider'

/**
 * Lite "आजची पोस्ट": copy the text, or send it on WhatsApp from the owner's own phone (share menu where
 * the phone has one, else a wa.me link). Nothing is posted by the app; no credit is used.
 */
export function SharePostActions({ text }: { text: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the text stays on screen to copy by hand.
    }
  }

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text })
        return
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return // the owner closed the share menu
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  return (
    <div className="grid grid-cols-[3fr_2fr] gap-3">
      <Button variant="accent" size="lg" className="w-full rounded-2xl px-3 whitespace-nowrap" onClick={share}>
        <MessageCircle aria-hidden className="size-5" />
        {t('liteHome.today.share')}
      </Button>
      <Button variant="secondary" size="lg" className="w-full rounded-2xl px-3 whitespace-nowrap" onClick={copy}>
        {copied ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
        <span aria-live="polite">{copied ? t('ai.copied') : t('ai.copy')}</span>
      </Button>
    </div>
  )
}
