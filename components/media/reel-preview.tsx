'use client'

import { Pause, Play, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { REEL_VIDEO } from '@/lib/config/media'
import { drawReelFrame, REEL_FONT, type ReelSource } from '@/lib/media/reel-frame'
import { buildTimeline, frameAt, sceneBackgrounds } from '@/lib/media/reel-timeline'
import type { StoryboardScene } from '@/lib/media/storyboard'
import { useI18n } from '@/lib/i18n/provider'

/**
 * Plays a storyboard in a 9:16 frame, drawn with the same code as the reel video (drawReelFrame): picture or shop
 * photo, typed text, shop name. A preview only — no video file is produced. Paused, it shows the texts in full.
 */
export function ReelPreview({
  scenes,
  urls,
  businessName,
  audioUrl,
  videoIds = [],
  shopPhotoIds = [],
  reelClipId = null,
}: {
  scenes: StoryboardScene[]
  urls: Record<string, string>
  businessName: string
  /** The reel's voiceover (signed URL); plays along with the preview. */
  audioUrl?: string | null
  /** Scene assets that are AI video clips (played muted, looping). */
  videoIds?: string[]
  /** The shop's own photos, shown behind scenes without a picture. */
  shopPhotoIds?: string[]
  /** The reel's AI video (Premium): runs behind every scene without its own picture. */
  reelClipId?: string | null
}) {
  const { t } = useI18n()
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [loaded, setLoaded] = useState(0)
  // The voiceover's length: the scenes stretch to it, as in the reel video.
  const [audioSeconds, setAudioSeconds] = useState<number | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sources = useRef(new Map<string, ReelSource>())
  const videos = useRef(new Map<string, HTMLVideoElement>())

  const timeline = useMemo(() => buildTimeline(scenes, audioUrl ? audioSeconds : null), [scenes, audioUrl, audioSeconds])
  const total = timeline.duration
  const usablePhotos = useMemo(() => shopPhotoIds.filter((id) => urls[id]), [shopPhotoIds, urls])
  const clipId = reelClipId && urls[reelClipId] ? reelClipId : null
  const backgrounds = useMemo(() => sceneBackgrounds(scenes, usablePhotos, clipId), [scenes, usablePhotos, clipId])
  const isVideo = (id: string) => videoIds.includes(id) || id === clipId
  const videoBackgrounds = [...new Set(backgrounds.filter((id): id is string => Boolean(id && urls[id] && isVideo(id))))]

  // Load pictures (and fonts) once; redraw as each arrives.
  useEffect(() => {
    let alive = true
    const done = () => alive && setLoaded((n) => n + 1)
    for (const id of new Set(backgrounds)) {
      if (!id || !urls[id] || id === clipId || videoIds.includes(id) || sources.current.has(id)) continue
      const image = new Image()
      image.decoding = 'async'
      image.onload = done
      image.src = urls[id]
      sources.current.set(id, image)
    }
    const sample = scenes.map((s) => s.on_screen_text).join(' ').slice(0, 200) || businessName
    void Promise.all([document.fonts.load(`700 80px ${REEL_FONT}`, sample), document.fonts.load(`700 30px ${REEL_FONT}`, businessName)])
      .catch(() => undefined)
      .then(done)
    return () => {
      alive = false
    }
  }, [backgrounds, urls, videoIds, clipId, scenes, businessName])

  const registerVideo = useCallback((id: string, element: HTMLVideoElement | null) => {
    if (element) {
      videos.current.set(id, element)
      sources.current.set(id, element)
    } else {
      videos.current.delete(id)
      sources.current.delete(id)
    }
  }, [])

  const draw = useCallback(
    (at: number, typing: boolean) => {
      const ctx = canvasRef.current?.getContext('2d')
      if (!ctx || !timeline.scenes.length) return
      drawReelFrame(ctx, { timeline, t: at, backgrounds, sources: sources.current, businessName, typing })
    },
    [timeline, backgrounds, businessName],
  )

  // Still frame (paused or edited): the texts in full, so the owner can read them.
  useEffect(() => {
    if (!playing) draw(elapsed, elapsed > 0 && elapsed < total)
  }, [playing, elapsed, total, draw, loaded])

  // Playback: one frame per screen refresh; the position text updates a few times a second.
  useEffect(() => {
    if (!playing) return
    const started = performance.now() - elapsed * 1000
    let frame = 0
    let last = 0
    const clips = [...videos.current.entries()]
    for (const [id, video] of clips) {
      // The reel's AI video runs through the whole reel: start it where the preview is.
      if (id === clipId && Number.isFinite(video.duration) && video.duration > 0) video.currentTime = elapsed % video.duration
      void video.play().catch(() => undefined)
    }
    const tick = (now: number) => {
      const at = (now - started) / 1000
      if (at >= total) {
        setElapsed(total)
        setPlaying(false)
        return
      }
      draw(at, true)
      if (now - last > 200) {
        last = now
        setElapsed(at)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      for (const [, video] of clips) video.pause()
    }
    // elapsed is read once when playback (re)starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, total, draw, clipId])

  // Keep the voiceover in step with the preview: start where the preview is, stop when it stops.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.currentTime = Math.min(elapsed, Number.isFinite(audio.duration) ? audio.duration : elapsed)
      void audio.play().catch(() => undefined)
    } else {
      audio.pause()
    }
    // elapsed is read once when playback (re)starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, audioUrl])

  const index = timeline.scenes.length ? frameAt(timeline, Math.min(elapsed, total - 0.001)).index : 0
  const finished = elapsed >= total && total > 0

  return (
    <div className="flex flex-col items-center gap-3">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="auto"
          className="hidden"
          onLoadedMetadata={(e) => setAudioSeconds(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : null)}
        />
      )}
      <div className="relative aspect-[9/16] w-full max-w-[15rem] overflow-hidden rounded-2xl bg-slate-900 shadow" aria-label={t('reel.previewLabel')} role="img">
        <canvas ref={canvasRef} width={REEL_VIDEO.width} height={REEL_VIDEO.height} className="size-full" />
        {/* AI clips play here (hidden) and are drawn on the canvas. */}
        {videoBackgrounds.map((id) => (
          <video
            key={id}
            ref={(element) => registerVideo(id, element)}
            src={urls[id]}
            muted
            loop
            playsInline
            preload="auto"
            onLoadedData={() => setLoaded((n) => n + 1)}
            className="pointer-events-none absolute top-0 left-0 size-px opacity-0"
          />
        ))}
        <p className="sr-only" aria-live="polite">
          {timeline.scenes[index]?.scene.on_screen_text}
        </p>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {t('reel.previewPosition', { n: index + 1, total: timeline.scenes.length, seconds: Math.floor(elapsed), duration: Math.round(total) })}
      </p>
      <div className="flex gap-2">
        {finished ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setElapsed(0)
              setPlaying(true)
            }}
          >
            <RotateCcw aria-hidden className="size-4" />
            {t('reel.replay')}
          </Button>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
            {playing ? t('reel.pause') : t('reel.play')}
          </Button>
        )}
      </div>
    </div>
  )
}
