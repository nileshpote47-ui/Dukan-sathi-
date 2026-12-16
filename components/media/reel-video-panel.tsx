'use client'

import { Clapperboard, Download, RefreshCw, TriangleAlert } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { saveReelVideoAction, startReelVideoUploadAction } from '@/app/dashboard/content/[id]/storyboard/actions'
import { ActionError } from '@/components/billing/action-error'
import { GoPublishButton } from '@/components/content/go-publish-button'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import type { PartClip } from '@/lib/media/reel-timeline'
import type { StoryboardScene } from '@/lib/media/storyboard'
import { cn } from '@/lib/utils/cn'
import { useMusicChoice } from './use-music-choice'

/*
 * Reel video (MP4): made on the owner's phone from the SAVED storyboard (pictures, on-screen text, shop name, the
 * saved voiceover and the background music chosen in the music panel), uploaded straight to the owner's private folder, then checked and recorded by the server.
 * The current video plays here, downloads, and can be published as a Reel / Short.
 */

type Phase = 'idle' | 'rendering' | 'uploading' | 'saving'

const RENDER_ERRORS: Record<string, MessageKey> = {
  unsupported: 'reelVideo.error.unsupported',
  audio_unsupported: 'reelVideo.error.audioUnsupported',
  picture: 'reelVideo.error.picture',
  audio: 'reelVideo.error.audio',
  music: 'reelVideo.error.music',
  encode: 'reelVideo.error.encode',
}

export function ReelVideoPanel({
  contentId,
  scenes,
  urls,
  businessName,
  voiceoverUrl,
  videoIds,
  shopPhotoIds,
  partClips,
  editable,
  status,
  extras,
  current,
}: {
  contentId: string
  /** The SAVED storyboard scenes (null = nothing saved yet). */
  scenes: StoryboardScene[] | null
  urls: Record<string, string>
  businessName: string
  voiceoverUrl: string | null
  /** Scene assets that are AI video clips. */
  videoIds?: string[]
  /** The shop's own photos, shown behind scenes without a picture. */
  shopPhotoIds?: string[]
  /** The reel's ready AI video parts (Premium): each behind its scenes without their own picture. */
  partClips?: PartClip[]
  editable: boolean
  /** The reel's status: once the video is made, a draft is marked ready on the owner's tap and then published. */
  status: string
  /** What goes into the video besides the scenes (voice, music, AI video): folded rows above the main button (stage 34). */
  extras?: ReactNode
  current: { url: string; downloadUrl: string | null; duration: number | null; audioCodec: string | null } | null
}) {
  const { t } = useI18n()
  const router = useRouter()
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<MessageKey | null>(null)
  const [supported, setSupported] = useState<boolean | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const [music] = useMusicChoice(contentId)

  useEffect(() => {
    let alive = true
    import('@/lib/media/reel-render')
      .then(({ reelVideoSupport }) => reelVideoSupport())
      .then((s) => alive && setSupported(Boolean(s.videoCodec)))
      .catch(() => alive && setSupported(false))
    return () => {
      alive = false
      abortRef.current?.abort()
    }
  }, [])

  const busy = phase !== 'idle'
  const blocked = !scenes?.length || !editable || supported === false

  const make = async () => {
    if (busy || !scenes) return
    setError(null)
    setProgress(0)
    setPhase('rendering')
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const { renderReel, ReelRenderError } = await import('@/lib/media/reel-render')
      // The chosen music, from the phone (downloaded once if it is not there yet).
      let track: { bytes: ArrayBuffer; volume: number; duck: boolean } | null = null
      if (music.trackId) {
        const { loadTrack } = await import('@/lib/media/music-library')
        const bytes = await loadTrack(music.trackId, controller.signal).catch(() => null)
        if (!bytes) return setError('reelVideo.error.music')
        track = { bytes, volume: music.volume, duck: music.duck }
      }
      let rendered
      try {
        rendered = await renderReel({ scenes, urls, businessName, audioUrl: voiceoverUrl, music: track, videoIds, shopPhotoIds, partClips, onProgress: setProgress, signal: controller.signal })
      } catch (e) {
        if (e instanceof ReelRenderError && e.reason === 'aborted') return
        return setError(e instanceof ReelRenderError ? (RENDER_ERRORS[e.reason] ?? 'reelVideo.error.encode') : 'reelVideo.error.encode')
      }

      setPhase('uploading')
      const link = await startReelVideoUploadAction(contentId)
      if (!link.ok || !link.data) return setError(link.ok ? 'media.error.uploadFailed' : link.error)
      const upload = await fetch(link.data.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'video/mp4', 'x-upsert': 'false' },
        body: rendered.blob,
        signal: controller.signal,
      }).catch(() => null)
      if (!upload?.ok) return setError('media.error.uploadFailed')

      setPhase('saving')
      const saved = await saveReelVideoAction({ content_id: contentId, path: link.data.path })
      if (!saved.ok) return setError(saved.error)
      router.refresh()
    } finally {
      abortRef.current = null
      setPhase('idle')
    }
  }

  const statusLine =
    phase === 'rendering'
      ? t('reelVideo.rendering', { percent: Math.round(progress * 100) })
      : phase === 'uploading'
        ? t('reelVideo.uploading')
        : phase === 'saving'
          ? t('reelVideo.checking')
          : null

  // One main button: "व्हिडिओ बनवा" until there is a video, then "लोकांना दाखवा" (making it again moves down). A draft
  // is marked ready by that tap (stage 34), so the owner never meets "mark it ready first".
  const makeButton = (main: boolean) => (
    <Button
      type="button"
      variant={main ? 'accent' : 'secondary'}
      size={main ? 'xl' : 'lg'}
      fullWidth
      className="rounded-2xl"
      onClick={() => void make()}
      disabled={blocked || busy || supported === null}
      loading={busy}
    >
      {current ? <RefreshCw aria-hidden className="size-5" /> : <Clapperboard aria-hidden className="size-5" />}
      {current ? t('reelVideo.makeAgain') : t('reelVideo.make')}
    </Button>
  )
  const publishMain = Boolean(current) && status !== 'ARCHIVED'

  return (
    <Card className="flex flex-col gap-3" data-testid="reel-video">
      <div>
        <CardTitle className="text-base">{t('reelVideo.title')}</CardTitle>
        <p className="mt-0.5 text-sm text-muted-foreground">{t('reelVideo.body')}</p>
      </div>

      {current && (
        <div className="flex flex-col gap-2 rounded-xl bg-muted p-3">
          <p className="text-sm font-medium">{t('reelVideo.current', { seconds: Math.round(current.duration ?? 0) })}</p>
          <video controls src={current.url} preload="metadata" playsInline className="aspect-[9/16] w-full max-w-[15rem] self-center rounded-xl bg-black" aria-label={t('reelVideo.player')} />
          {current.audioCodec === 'Opus' && (
            <p className="flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-400">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {t('reelVideo.opusWarning')}
            </p>
          )}
        </div>
      )}

      {!scenes?.length && <p className="text-sm text-muted-foreground">{t('reelVideo.saveFirst')}</p>}
      {supported === false && <p className="text-sm text-muted-foreground">{t('reelVideo.error.unsupported')}</p>}
      {/* Voice, music and AI video sit right above the button that puts them in the video (each fold says what is on). */}
      {scenes?.length && extras ? <div className="flex flex-col gap-2">{extras}</div> : null}

      {busy && (
        <div className="flex flex-col gap-1.5" role="status" aria-live="polite">
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary gradient-progress transition-[width]" style={{ width: `${phase === 'rendering' ? Math.round(progress * 100) : 100}%` }} />
          </div>
          <p className="text-sm text-muted-foreground">{statusLine}</p>
          <p className="text-xs text-muted-foreground">{t('reelVideo.keepOpen')}</p>
        </div>
      )}

      <ActionError messageKey={error} />

      {publishMain ? (
        <GoPublishButton contentId={contentId} status={status} label={t('reelVideo.publish')} />
      ) : (
        makeButton(true)
      )}
      {(publishMain || current?.downloadUrl) && (
        <div className={cn('grid gap-2', publishMain && current?.downloadUrl ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1')}>
          {publishMain && makeButton(false)}
          {current?.downloadUrl && (
            <a href={current.downloadUrl} className={cn(buttonVariants({ variant: 'secondary', size: 'lg', fullWidth: true }), 'rounded-2xl')}>
              <Download aria-hidden className="size-5" />
              {t('reelVideo.download')}
            </a>
          )}
        </div>
      )}
      {phase === 'rendering' && (
        <Button type="button" variant="ghost" onClick={() => abortRef.current?.abort()}>
          {t('common.cancel')}
        </Button>
      )}
    </Card>
  )
}
