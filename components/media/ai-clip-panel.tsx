'use client'

import { Film, Sparkles, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { checkAiClipAction, removeAiClipAction, startAiClipAction, writeAiVideoPartsAction } from '@/app/dashboard/content/[id]/storyboard/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { AI_CLIP } from '@/lib/config/ai-video'
import type { MessageKey } from '@/lib/i18n'
import { partClipSeconds } from '@/lib/media/ai-video-parts'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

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

export interface AiVideoPartView {
  id: string
  /** 1-based. */
  number: number
  /** Planned seconds in the reel. */
  start: number
  end: number
  /** The storyboard scene numbers (1-based) the part covers. */
  scenes: number[]
  /** What the part's video shows, written by AI in the reel's language. */
  summary: string
  /** The part's current video (ready or being made). */
  clip: ReelClip | null
}

/*
 * Premium AI video in parts (owner's request, 2026-12-05). Step 1: AI writes, from the SAVED storyboard, what each part
 * of about 8-10 seconds shows (one AI writing credit). Step 2: the owner makes each part's video (as long as the part), one at a time
 * (one AI video each; released if it fails). A part's video plays behind its scenes without their own picture, under
 * the owner's text and voice. The page asks for a video being made every few seconds and refreshes when it is ready.
 */
export function ReelAiVideoPanel({
  contentId,
  access,
  parts,
  stale,
  planned,
  bare = false,
}: {
  contentId: string
  access: AiVideoAccess
  /** The written parts (null = not written yet). */
  parts: AiVideoPartView[] | null
  /** The storyboard changed after the parts were written. */
  stale: boolean
  /** How many parts the saved storyboard makes, and its length in seconds. */
  planned: { parts: number; seconds: number }
  /** Inside a fold that already shows the title: no card and no heading of its own. */
  bare?: boolean
}) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [confirm, setConfirm] = useState<{ kind: 'make'; part: AiVideoPartView } | { kind: 'remove'; part: AiVideoPartView } | { kind: 'rewrite' } | null>(null)
  const [busy, setBusy] = useState<'write' | 'make' | 'remove' | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(() => parts?.find((p) => p.clip?.status === 'GENERATING')?.clip?.id ?? null)
  const [left, setLeft] = useState(access.remaining)
  const [starting, setStarting] = useState<string | null>(null)
  const busyRef = useRef(false)
  // The part whose video is being made, the parts made ready on this page (the page refresh can come later than the
  // owner's next tap) and the latest parts, for the "now make part n" message.
  const pendingPartId = useRef<string | null>(parts?.find((p) => p.clip?.id === pendingId)?.id ?? null)
  const madeReady = useRef(new Set<string>())
  const latestParts = useRef(parts)
  useEffect(() => {
    latestParts.current = parts
  }, [parts])
  // The first part without a ready video: the one the owner is asked to make next.
  const next = parts?.find((p) => p.clip?.status !== 'READY') ?? null
  const hasVideos = Boolean(parts?.some((p) => p.clip))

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
          const doneId = pendingPartId.current
          if (doneId) madeReady.current.add(doneId)
          const all = latestParts.current ?? []
          const done = all.find((p) => p.id === doneId)
          const after = all.find((p) => !madeReady.current.has(p.id) && p.clip?.status !== 'READY')
          toast.success(after ? t('aiVideo.parts.readyNext', { n: done?.number ?? 1, next: after.number }) : t('aiVideo.parts.readyAll'))
          router.refresh()
        } else {
          // A video that could not be made is not charged: its AI video is given back.
          setLeft((n) => Math.min(access.limit, n + 1))
          setError(result.data.error ?? 'aiVideo.error.failed')
        }
        return
      }
      timer = setTimeout(tick, AI_CLIP.pollMs)
    }
    timer = setTimeout(tick, 1000)
    return () => {
      alive = false
      clearTimeout(timer)
    }
    // toast/router/t/access are stable for one video (the parts are read from latestParts); the effect restarts only for a new video.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingId])

  if (!access.configured) return null
  if (access.limit < 1) return <AiVideoPremiumNote />

  const run = async (kind: 'write' | 'make' | 'remove', task: () => Promise<void>) => {
    if (busyRef.current) return
    busyRef.current = true
    setConfirm(null)
    setBusy(kind)
    setError(null)
    try {
      await task()
    } finally {
      busyRef.current = false
      setBusy(null)
    }
  }
  const write = () =>
    run('write', async () => {
      const result = await writeAiVideoPartsAction({ content_id: contentId })
      if (!result.ok) return setError(result.error)
      toast.success(t('aiVideo.parts.written'))
      router.refresh()
    })
  const make = (part: AiVideoPartView) =>
    run('make', async () => {
      setStarting(part.id)
      const result = await startAiClipAction({ content_id: contentId, part_id: part.id }).finally(() => setStarting(null))
      if (!result.ok || !result.data) return setError(result.ok ? 'aiVideo.error.failed' : result.error)
      if (result.data.id !== pendingId) setLeft((n) => Math.max(0, n - 1))
      pendingPartId.current = part.id
      setPendingId(result.data.id)
    })
  const remove = (part: AiVideoPartView) =>
    run('remove', async () => {
      if (!part.clip || part.clip.status !== 'READY') return
      const result = await removeAiClipAction(part.clip.id)
      if (!result.ok) return setError(result.error)
      madeReady.current.delete(part.id)
      toast.success(t('aiVideo.removed'))
      router.refresh()
    })
  const askWrite = () => (hasVideos ? setConfirm({ kind: 'rewrite' }) : void write())
  const time = (part: AiVideoPartView) => t('aiVideo.parts.time', { from: Math.round(part.start), to: Math.round(part.end) })
  const sceneList = (part: AiVideoPartView) =>
    part.scenes.length === 1 ? t('aiVideo.parts.scene', { n: part.scenes[0] }) : t('aiVideo.parts.scenes', { from: part.scenes[0], to: part.scenes[part.scenes.length - 1] })

  const Root = bare ? 'div' : Card
  return (
    <Root role="region" className="flex flex-col gap-3" aria-labelledby={bare ? undefined : 'reel-ai-video'} aria-label={bare ? t('aiVideo.title') : undefined}>
      {!bare && (
        <CardTitle id="reel-ai-video" className="flex items-center gap-2 text-base">
          <Film aria-hidden className="size-5 text-primary" />
          {t('aiVideo.title')}
        </CardTitle>
      )}
      <p className="text-sm text-muted-foreground">{t('aiVideo.description')}</p>

      {!parts && (
        <>
          <p className="text-sm">{t('aiVideo.parts.howMany', { parts: planned.parts, seconds: planned.seconds })}</p>
          <div>
            <Button type="button" onClick={askWrite} loading={busy === 'write'} disabled={Boolean(busy)}>
              <Sparkles aria-hidden className="size-4" />
              {t('aiVideo.parts.write')}
            </Button>
          </div>
        </>
      )}

      {parts && stale && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm" role="status">
          <p>{t('aiVideo.parts.stale')}</p>
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={askWrite} loading={busy === 'write'} disabled={Boolean(busy) || Boolean(pendingId)}>
              <Sparkles aria-hidden className="size-4" />
              {t('aiVideo.parts.rewrite')}
            </Button>
          </div>
        </div>
      )}

      {parts && (
        <ol className="flex flex-col gap-3" aria-label={t('aiVideo.parts.list')}>
          {parts.map((part) => {
            const ready = part.clip?.status === 'READY' && part.clip.url && part.clip.id !== pendingId ? part.clip : null
            const making = part.clip?.id === pendingId && Boolean(pendingId)
            const isNext = !pendingId && next?.id === part.id
            return (
              <li key={part.id} className={cn('flex flex-col gap-2 rounded-xl border p-3', isNext && !stale ? 'border-primary/60 bg-primary/5' : 'border-border')} aria-label={t('aiVideo.parts.label', { n: part.number })}>
                <p className="text-sm font-medium">
                  {t('aiVideo.parts.label', { n: part.number })} <span className="font-normal text-muted-foreground">· {time(part)} · {sceneList(part)}</span>
                </p>
                <p className="text-sm text-muted-foreground">{part.summary}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {ready && (
                    <video src={ready.url!} muted loop playsInline autoPlay preload="metadata" aria-label={t('aiVideo.parts.video', { n: part.number })} className="aspect-[9/16] w-16 shrink-0 rounded-lg bg-slate-900 object-cover" />
                  )}
                  {making ? (
                    <p className="text-sm text-muted-foreground" role="status">
                      {t('aiVideo.making')} {t('aiVideo.makingHint')}
                    </p>
                  ) : (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant={isNext && !ready ? 'primary' : 'secondary'}
                        onClick={() => setConfirm({ kind: 'make', part })}
                        loading={busy === 'make' && starting === part.id}
                        disabled={stale || left < 1 || Boolean(pendingId) || Boolean(busy)}
                      >
                        <Sparkles aria-hidden className="size-4" />
                        {ready ? t('aiVideo.parts.makeAgain', { n: part.number }) : t('aiVideo.parts.make', { n: part.number })}
                      </Button>
                      {ready && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => setConfirm({ kind: 'remove', part })} disabled={Boolean(busy)}>
                          <Trash2 aria-hidden className="size-4" />
                          {t('aiVideo.remove')}
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {parts && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{t('aiVideo.left', { n: left, limit: access.limit })}</span>
          {!stale && (
            <Button type="button" variant="ghost" size="sm" onClick={askWrite} loading={busy === 'write'} disabled={Boolean(busy) || Boolean(pendingId)}>
              {t('aiVideo.parts.rewrite')}
            </Button>
          )}
        </div>
      )}
      <ActionError messageKey={error} />

      <Dialog
        open={confirm?.kind === 'make'}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === 'make' ? t('aiVideo.confirmTitle', { n: confirm.part.number }) : ''}
        description={confirm?.kind === 'make' ? t('aiVideo.confirmBody', { n: confirm.part.number, seconds: partClipSeconds(confirm.part), left }) : ''}
        closeLabel={t('common.close')}
      >
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setConfirm(null)}>
            {t('common.cancel')}
          </Button>
          <Button type="button" onClick={() => confirm?.kind === 'make' && void make(confirm.part)}>
            {t('aiVideo.confirm')}
          </Button>
        </div>
      </Dialog>
      <Dialog open={confirm?.kind === 'remove'} onClose={() => setConfirm(null)} title={t('aiVideo.removeTitle')} description={t('aiVideo.removeBody')} closeLabel={t('common.close')}>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setConfirm(null)}>
            {t('common.cancel')}
          </Button>
          <Button type="button" variant="danger" onClick={() => confirm?.kind === 'remove' && void remove(confirm.part)}>
            {t('aiVideo.remove')}
          </Button>
        </div>
      </Dialog>
      <Dialog open={confirm?.kind === 'rewrite'} onClose={() => setConfirm(null)} title={t('aiVideo.parts.rewriteTitle')} description={t('aiVideo.parts.rewriteBody')} closeLabel={t('common.close')}>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setConfirm(null)}>
            {t('common.cancel')}
          </Button>
          <Button type="button" onClick={() => void write()}>
            {t('aiVideo.parts.rewrite')}
          </Button>
        </div>
      </Dialog>
    </Root>
  )
}
