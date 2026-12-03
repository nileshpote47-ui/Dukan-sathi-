'use client'

import { Film, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { checkAiClipAction, startAiClipAction } from '@/app/dashboard/content/[id]/storyboard/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { AI_CLIP } from '@/lib/config/ai-video'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'

/** Shown once on the storyboard for plans without AI video. */
export function AiVideoPremiumNote() {
  const { t } = useI18n()
  return (
    <p className="flex flex-wrap items-center gap-1.5 rounded-xl border border-dashed border-primary/40 px-3 py-2 text-sm text-muted-foreground">
      <Film aria-hidden className="size-4 text-primary" />
      {t('aiVideo.premiumOnly')}{' '}
      <Link href="/dashboard/billing" className="font-medium text-primary underline underline-offset-4">
        {t('aiVideo.seePlans')}
      </Link>
    </p>
  )
}

export interface AiVideoAccess {
  /** AI video is set up on the server. */
  configured: boolean
  /** The plan's monthly AI clips (0 = not in the plan). */
  limit: number
  remaining: number
}

/*
 * Premium AI video (Google Veo) for one storyboard scene: an 8-second moving background made from the SAVED scene's
 * visual direction. One explicit tap = one clip (credit released if it fails). The page asks for the result every few
 * seconds; when ready, the clip becomes the scene's background (the owner then saves the storyboard).
 */
export function AiClipPanel({
  contentId,
  sceneId,
  saved,
  access,
  pendingId,
  onPending,
  onReady,
  onSpent,
  disabled,
}: {
  contentId: string
  sceneId: string
  /** The scene is in the saved storyboard (the server builds the prompt from saved data). */
  saved: boolean
  access: AiVideoAccess
  /** A clip of this scene still being made (e.g. after reopening the page). */
  pendingId: string | null
  onPending: (id: string | null) => void
  onReady: (clip: { id: string; url: string | null }) => void
  onSpent: () => void
  disabled?: boolean
}) {
  const { t } = useI18n()
  const [confirm, setConfirm] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const busy = useRef(false)

  // Ask for the result of a clip being made.
  useEffect(() => {
    if (!pendingId) return
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      const result = await checkAiClipAction(pendingId).catch(() => null)
      if (!alive) return
      if (result?.ok && result.data) {
        if (result.data.status === 'READY') {
          onPending(null)
          onReady({ id: result.data.id, url: result.data.url })
          return
        }
        if (result.data.status === 'FAILED') {
          onPending(null)
          setError(result.data.error ?? 'aiVideo.error.failed')
          return
        }
      }
      timer = setTimeout(tick, AI_CLIP.pollMs)
    }
    timer = setTimeout(tick, 1000)
    return () => {
      alive = false
      clearTimeout(timer)
    }
    // onPending/onReady are stable enough for this effect (it restarts only for a new clip).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingId])

  if (!access.configured) return null
  if (access.limit < 1) return <AiVideoPremiumNote />

  const start = async () => {
    if (busy.current) return
    busy.current = true
    setConfirm(false)
    setStarting(true)
    setError(null)
    try {
      const result = await startAiClipAction({ content_id: contentId, scene_id: sceneId })
      if (!result.ok || !result.data) return setError(result.ok ? 'aiVideo.error.failed' : result.error)
      onSpent()
      onPending(result.data.id)
    } finally {
      busy.current = false
      setStarting(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-dashed border-primary/40 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="secondary" onClick={() => setConfirm(true)} loading={starting || Boolean(pendingId)} disabled={disabled || !saved || access.remaining < 1 || Boolean(pendingId)}>
          <Sparkles aria-hidden className="size-4" />
          {pendingId ? t('aiVideo.making') : t('aiVideo.make')}
        </Button>
        <span className="text-xs text-muted-foreground">{t('aiVideo.left', { n: access.remaining, limit: access.limit })}</span>
      </div>
      {pendingId && <p className="text-xs text-muted-foreground" role="status">{t('aiVideo.makingHint')}</p>}
      {!saved && <p className="text-xs text-muted-foreground">{t('aiVideo.saveFirst')}</p>}
      <ActionError messageKey={error} />
      <Dialog open={confirm} onClose={() => setConfirm(false)} title={t('aiVideo.confirmTitle')} description={t('aiVideo.confirmBody', { n: access.remaining })} closeLabel={t('common.close')}>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setConfirm(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="button" onClick={() => void start()}>
            {t('aiVideo.confirm')}
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
