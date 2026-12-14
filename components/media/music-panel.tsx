'use client'

import { Check, Download, Headphones, Music, Play, Square, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { REEL_VIDEO } from '@/lib/config/media'
import { MUSIC_MOODS, MUSIC_TOTAL_BYTES, MUSIC_TRACKS, MUSIC_VOLUME, type MusicTrackId } from '@/lib/config/music'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { decodeTrack, decodeVoice, dropOldMusic, loadTrack, removeAllTracks, saveAllTracks, savedTracks } from '@/lib/media/music-library'
import { mixReelAudio } from '@/lib/media/music-mix'
import { buildTimeline } from '@/lib/media/reel-timeline'
import type { StoryboardScene } from '@/lib/media/storyboard'
import { cn } from '@/lib/utils/cn'
import { useMusicChoice } from './use-music-choice'

/*
 * Background music for the reel (owner's request, 2026-12-14): pick one of DukaanSathi's own tracks, hear it, set
 * its level and whether it goes down under the voice, and listen to the voice and music together before making the
 * video. Tracks are kept on the phone after the first play (works without internet); no AI, no credits.
 */

const mb = (bytes: number) => (bytes / 1_000_000).toFixed(1)

/** The music fold's one-line status: the chosen song, read from the phone. */
export function MusicFoldStatus({ contentId }: { contentId: string }) {
  const { t } = useI18n()
  const [choice] = useMusicChoice(contentId)
  return <>{choice.trackId ? t('reel.fold.musicOn', { name: t(`music.track.${choice.trackId}` as MessageKey) }) : t('reel.fold.musicOff')}</>
}

export function MusicPanel({
  contentId,
  scenes,
  voiceoverUrl,
  bare = false,
}: {
  /** Inside a fold card: no card of its own and no heading (the fold shows them). */
  bare?: boolean
  contentId: string
  /** The SAVED storyboard scenes (the reel's length comes from them and the voice). */
  scenes: StoryboardScene[] | null
  voiceoverUrl: string | null
}) {
  const { t } = useI18n()
  const [choice, setChoice] = useMusicChoice(contentId)
  const [saved, setSaved] = useState<Set<MusicTrackId>>(new Set())
  const [loading, setLoading] = useState<MusicTrackId | null>(null)
  const [playing, setPlaying] = useState<MusicTrackId | null>(null)
  const [mix, setMix] = useState<'idle' | 'preparing' | 'playing'>('idle')
  const [all, setAll] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlRef = useRef<string | null>(null)
  const mixRef = useRef<{ context: AudioContext; source: AudioBufferSourceNode } | null>(null)

  const refreshSaved = () => savedTracks().then(setSaved).catch(() => undefined)

  useEffect(() => {
    void dropOldMusic()
      .then(() => savedTracks())
      .then(setSaved)
      .catch(() => undefined)
    return () => {
      audioRef.current?.pause()
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      mixRef.current?.source.stop()
      void mixRef.current?.context.close()
    }
  }, [])

  const stopPreview = () => {
    audioRef.current?.pause()
    audioRef.current = null
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setPlaying(null)
  }
  const stopMix = () => {
    try {
      mixRef.current?.source.stop()
    } catch {
      // already stopped
    }
    void mixRef.current?.context.close()
    mixRef.current = null
    setMix('idle')
  }

  /** Gets a track (from the phone, or downloads and keeps it). */
  const fetchTrack = async (id: MusicTrackId) => {
    setLoading(id)
    try {
      const bytes = await loadTrack(id)
      setSaved((now) => new Set(now).add(id))
      return bytes
    } catch {
      setError('music.error.load')
      return null
    } finally {
      setLoading(null)
    }
  }

  const togglePreview = async (id: MusicTrackId) => {
    setError(null)
    stopMix()
    if (playing === id) return stopPreview()
    stopPreview()
    const bytes = await fetchTrack(id)
    if (!bytes) return
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }))
    urlRef.current = url
    const audio = new Audio(url)
    audioRef.current = audio
    audio.onended = () => setPlaying((now) => (now === id ? null : now))
    setPlaying(id)
    await audio.play().catch(() => {
      setError('music.error.play')
      setPlaying(null)
    })
  }

  const pick = async (id: MusicTrackId | null) => {
    setError(null)
    setChoice({ ...choice, trackId: id })
    if (id && !saved.has(id)) await fetchTrack(id)
  }

  const listen = async () => {
    if (mix !== 'idle') return stopMix()
    if (!choice.trackId || !scenes?.length) return
    setError(null)
    stopPreview()
    setMix('preparing')
    try {
      const rate = REEL_VIDEO.audioSampleRate
      const bytes = await fetchTrack(choice.trackId)
      if (!bytes) return setMix('idle')
      const voice = voiceoverUrl
        ? await decodeVoice(voiceoverUrl, rate).catch(() => {
            setError('music.error.voice')
            return null
          })
        : null
      if (voiceoverUrl && !voice) return setMix('idle')
      const music = await decodeTrack(bytes, rate)
      const timeline = buildTimeline(scenes, voice ? voice.length / rate : null)
      const frames = Math.round(timeline.duration * rate)
      const channels = mixReelAudio({ voice, music, frames, sampleRate: rate, volume: choice.volume, duck: choice.duck })
      const context = new AudioContext()
      const buffer = context.createBuffer(channels.length, frames, rate)
      channels.forEach((data, c) => buffer.copyToChannel(data as Float32Array<ArrayBuffer>, c))
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      source.onended = () => {
        if (mixRef.current?.source === source) stopMix()
      }
      mixRef.current = { context, source }
      source.start()
      setMix('playing')
    } catch {
      setError('music.error.play')
      stopMix()
    }
  }

  const keepAll = async () => {
    setError(null)
    setAll({ done: saved.size, total: MUSIC_TRACKS.length })
    try {
      await saveAllTracks((done, total) => setAll({ done, total }))
    } catch {
      setError('music.error.load')
    } finally {
      setAll(null)
      void refreshSaved()
    }
  }

  const removeAll = async () => {
    stopPreview()
    await removeAllTracks()
    void refreshSaved()
  }

  const current = MUSIC_TRACKS.find((track) => track.id === choice.trackId)
  const trackName = (id: MusicTrackId) => t(`music.track.${id}` as MessageKey)
  const allSaved = saved.size === MUSIC_TRACKS.length

  const Root = bare ? 'div' : Card
  return (
    <Root className="flex flex-col gap-4">
      {bare ? (
        <p className="text-sm text-muted-foreground">{t('music.body')}</p>
      ) : (
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
            <Music aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-base">{t('music.title')}</CardTitle>
            <p className="mt-0.5 text-sm text-muted-foreground">{t('music.body')}</p>
          </div>
        </div>
      )}

      <p className="rounded-xl bg-muted px-3 py-2 text-sm font-medium" aria-live="polite">
        {current ? t('music.current', { name: trackName(current.id) }) : t('music.currentNone')}
      </p>

      <div role="radiogroup" aria-label={t('music.title')} className="flex flex-col gap-4">
        <button
          type="button"
          role="radio"
          aria-checked={!choice.trackId}
          onClick={() => void pick(null)}
          className={cn(
            'flex min-h-11 items-center rounded-xl border-2 px-3 text-left text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-ring',
            !choice.trackId ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:border-primary/60',
          )}
        >
          {t('music.none')}
        </button>
        {MUSIC_MOODS.map((mood) => (
          <div key={mood} className="flex flex-col gap-2">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(`music.mood.${mood}` as MessageKey)}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MUSIC_TRACKS.filter((track) => track.mood === mood).map((track) => {
                const selected = choice.trackId === track.id
                const name = trackName(track.id)
                return (
                  <div
                    key={track.id}
                    className={cn(
                      'flex items-center gap-1 rounded-xl border-2 transition',
                      selected ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:border-primary/60',
                    )}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => void pick(track.id)}
                      className="flex min-h-14 min-w-0 flex-1 flex-col items-start justify-center rounded-xl px-3 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        {name}
                        {saved.has(track.id) && <Check aria-label={t('music.saved')} className="size-3.5 text-primary" />}
                      </span>
                      <span className="text-xs text-muted-foreground">{t(`music.hint.${track.id}` as MessageKey)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void togglePreview(track.id)}
                      aria-label={playing === track.id ? t('music.stop') : t('music.play', { name })}
                      className="mr-1 flex size-11 shrink-0 items-center justify-center rounded-full text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {loading === track.id ? (
                        <Spinner className="size-4" />
                      ) : playing === track.id ? (
                        <Square aria-hidden className="size-4 fill-current" />
                      ) : (
                        <Play aria-hidden className="size-4 fill-current" />
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {current && (
        <div className="flex flex-col gap-3 rounded-xl bg-muted p-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span className="flex items-center justify-between">
              {t('music.volume')}
              <span className="text-muted-foreground tabular-nums">{t('music.volumeValue', { percent: choice.volume })}</span>
            </span>
            <input
              type="range"
              min={MUSIC_VOLUME.min}
              max={MUSIC_VOLUME.max}
              step={MUSIC_VOLUME.step}
              value={choice.volume}
              onChange={(e) => setChoice({ ...choice, volume: Number(e.target.value) })}
              className="h-11 w-full accent-primary"
            />
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <Checkbox checked={choice.duck} disabled={!voiceoverUrl} onChange={(e) => setChoice({ ...choice, duck: e.target.checked })} />
            <span>{t('music.duck')}</span>
          </label>
          {!voiceoverUrl && <p className="text-xs text-muted-foreground">{t('music.duckNoVoice')}</p>}
          <Button type="button" variant="secondary" onClick={() => void listen()} disabled={!scenes?.length || mix === 'preparing'}>
            {mix === 'preparing' ? <Spinner className="size-4" /> : mix === 'playing' ? <Square aria-hidden className="size-4 fill-current" /> : <Headphones aria-hidden className="size-4" />}
            {mix === 'preparing' ? t('music.preparing') : mix === 'playing' ? t('music.listening') : voiceoverUrl ? t('music.listen') : t('music.listenNoVoice')}
          </Button>
          <p className="text-xs text-muted-foreground">{t('music.remakeHint')}</p>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-destructive-soft px-3 py-2 text-sm text-destructive">
          {t(error)}
        </p>
      )}

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        {all ? (
          <div className="flex flex-col gap-1.5" role="status" aria-live="polite">
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary gradient-progress transition-[width]" style={{ width: `${Math.round((all.done / all.total) * 100)}%` }} />
            </div>
            <p className="text-sm text-muted-foreground">{t('music.savingAll', { done: all.done, total: all.total })}</p>
          </div>
        ) : allSaved ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
              <Check aria-hidden className="size-4" />
              {t('music.allSaved', { total: MUSIC_TRACKS.length })}
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={() => void removeAll()}>
              <Trash2 aria-hidden className="size-4" />
              {t('music.removeAll')}
            </Button>
          </div>
        ) : (
          <>
            {saved.size > 0 && <p className="text-xs text-muted-foreground">{t('music.someSaved', { done: saved.size, total: MUSIC_TRACKS.length })}</p>}
            <Button type="button" variant="secondary" onClick={() => void keepAll()}>
              <Download aria-hidden className="size-4" />
              {t('music.saveAll', { size: mb(MUSIC_TOTAL_BYTES) })}
            </Button>
          </>
        )}
        <p className="text-xs text-muted-foreground">{t('music.free')}</p>
      </div>
    </Root>
  )
}
