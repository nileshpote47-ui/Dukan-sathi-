'use client'

import { Film, Sparkles, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { checkAiClipAction, removeAiClipAction, startAiClipAction } from '@/app/dashboard/content/[id]/storyboard/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { AI_CLIP } from '@/lib/config/ai-video'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'

/** Shown on the storyboard for plans without AI video. */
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
  /** The plan's monthly AI videos (0 = not in the plan). */
  limit: number
  remaining: number
}

export interface ReelClip {
  id: string
  status: 'GENERATING' | 'READY'
  url: string | null
}

/*
 * Premium AI video for the whole reel (Google Veo): one 8-second moving background made from the SAVED storyboard's
 * scenes. It plays behind every scene without its own picture (instead of the shop photos), under the owner's text
 * and voice. One explicit tap = one video (credit released if it fails); the page asks for the result every few
 * seconds and refreshes when it is ready.
 */
export function ReelAiVideoPanel({ contentId, access, current }: { contentId: string; access: AiVideoAccess; current: ReelClip | null }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [confirm, setConfirm] = useState<'make' | 'remove' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(current?.status === 'GENERATING' ? current.id : null)
  const [left, setLeft] = useState(access.remaining)
  const busyRef = useRef(false)
  const ready = current?.status === 'READY' && current.url ? current : null

  // Ask for the result of the video being made.
  useEffect(() => {
    if (!pendingId) return
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      const result = await checkAiClipAction(pendingId).catch(() => null)
      if (!alive) return
      if (result?.ok && result.data && result.data.status !== 'GENERATING') {
        setPendingId(null)
        if (result.data.status === 'READY') {
          toast.success(t('aiVideo.ready'))
          router.refresh()
        } else setError(result.data.error ?? 'aiVideo.error.failed')
        return
      }
      timer = setTimeout(tick, AI_CLIP.pollMs)
    }
    timer = setTimeout(tick, 1000)
    return () => {
      alive = false
      clearTimeout(timer)
    }
    // toast/router/t are stable; the effect restarts only for a new video.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingId])

  if (!access.configured) return null
  if (access.limit < 1) return <AiVideoPremiumNote />

  const run = async (task: () => Promise<void>) => {
    if (busyRef.current) return
    busyRef.current = true
    setConfirm(null)
    setBusy(true)
    setError(null)
    try {
      await task()
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  const make = () =>
    run(async () => {
      const result = await startAiClipAction({ content_id: contentId })
      if (!result.ok || !result.data) return setError(result.ok ? 'aiVideo.error.failed' : result.error)
      if (result.data.id !== current?.id) setLeft((n) => Math.max(0, n - 1))
      setPendingId(result.data.id)
    })
  const remove = () =>
    run(async () => {
      if (!ready) return
      const result = await removeAiClipAction(ready.id)
      if (!result.ok) return setError(result.error)
      toast.success(t('aiVideo.removed'))
      router.refresh()
    })

  return (
    <Card role="region" className="flex flex-col gap-3" aria-labelledby="reel-ai-video">
      <CardTitle id="reel-ai-video" className="flex items-center gap-2 text-base">
        <Film aria-hidden className="size-5 text-primary" />
        {t('aiVideo.title')}
      </CardTitle>
      <p className="text-sm text-muted-foreground">{t('aiVideo.description')}</p>

      {ready && !pendingId && (
        <div className="flex items-start gap-3">
          <video src={ready.url!} muted loop playsInline autoPlay preload="metadata" aria-label={t('aiVideo.current')} className="aspect-[9/16] w-24 shrink-0 rounded-xl bg-slate-900 object-cover" />
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-sm font-medium">{t('aiVideo.inUse')}</p>
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirm('remove')} disabled={busy}>
              <Trash2 aria-hidden className="size-4" />
              {t('aiVideo.remove')}
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant={ready ? 'secondary' : 'primary'} onClick={() => setConfirm('make')} loading={busy || Boolean(pendingId)} disabled={left < 1 || Boolean(pendingId)}>
          <Sparkles aria-hidden className="size-4" />
          {pendingId ? t('aiVideo.making') : ready ? t('aiVideo.makeAgain') : t('aiVideo.make')}
        </Button>
        <span className="text-xs text-muted-foreground">{t('aiVideo.left', { n: left, limit: access.limit })}</span>
      </div>
      {pendingId && (
        <p className="text-xs text-muted-foreground" role="status">
          {t('aiVideo.makingHint')}
        </p>
      )}
      <ActionError messageKey={error} />

      <Dialog
        open={confirm === 'make'}
        onClose={() => setConfirm(null)}
        title={t('aiVideo.confirmTitle')}
        description={t('aiVideo.confirmBody', { n: left })}
        closeLabel={t('common.close')}
      >
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setConfirm(null)}>
            {t('common.cancel')}
          </Button>
          <Button type="button" onClick={() => void make()}>
            {t('aiVideo.confirm')}
          </Button>
        </div>
      </Dialog>
      <Dialog open={confirm === 'remove'} onClose={() => setConfirm(null)} title={t('aiVideo.removeTitle')} description={t('aiVideo.removeBody')} closeLabel={t('common.close')}>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setConfirm(null)}>
            {t('common.cancel')}
          </Button>
          <Button type="button" variant="danger" onClick={() => void remove()}>
            {t('aiVideo.remove')}
          </Button>
        </div>
      </Dialog>
    </Card>
  )
}
