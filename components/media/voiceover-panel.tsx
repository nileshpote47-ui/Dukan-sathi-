'use client'

import { Download, Mic, Play, Square, Star } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { generateVoiceoverAction } from '@/app/dashboard/content/[id]/storyboard/actions'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { LANGUAGES, type LanguageCode } from '@/lib/config/languages'
import { defaultVoiceFor, getVoice, voicesFor, voiceSampleUrl, type VoiceGender, type VoiceId } from '@/lib/config/voiceover'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

/*
 * Reel voiceover (Phase 9, Stage 3b): the owner's own voiceover lines from the SAVED storyboard are read
 * aloud in the language they are written in. One explicit tap = one metered voiceover. The result plays
 * with the preview and can be downloaded as MP3. The picker shows that language's native voices and marks
 * the best two "Recommended" (owner's request, 2026-12-05); the recommended female voice is pre-selected.
 */
export function VoiceoverPanel({
  contentId,
  available,
  remaining,
  hasLines,
  editable,
  current,
  language,
  fromLines,
  reelLanguage,
  bare = false,
}: {
  contentId: string
  available: boolean
  remaining: number | null
  /** The saved storyboard has at least one voiceover line. */
  hasLines: boolean
  editable: boolean
  current: { url: string; downloadUrl: string | null; voice: VoiceId } | null
  /** The language the voice speaks: the saved lines' language (worked out on the server), else the reel's. */
  language: LanguageCode
  /** `language` was read from the owner's lines (not just the reel's setting). */
  fromLines: boolean
  /** The reel's language setting, to explain when the lines are in another language. */
  reelLanguage: LanguageCode
  /** Inside a fold that already shows the title: no card and no heading of its own. */
  bare?: boolean
}) {
  const { t } = useI18n()
  const router = useRouter()
  const options = voicesFor(language)
  const [voice, setVoice] = useState<VoiceId>(
    current && options.some((option) => option.id === current.voice) ? current.voice : defaultVoiceFor(language),
  )
  const currentVoice = current ? getVoice(current.voice) : undefined
  const languageName = (code: LanguageCode) => LANGUAGES.find((l) => l.code === code)?.nativeLabel ?? code
  // Free samples: one short clip per voice, one playing at a time.
  const sampleRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState<VoiceId | null>(null)
  useEffect(() => () => sampleRef.current?.pause(), [])

  function toggleSample(id: VoiceId) {
    sampleRef.current?.pause()
    if (playing === id) return setPlaying(null)
    const audio = new Audio(voiceSampleUrl(id))
    sampleRef.current = audio
    audio.onended = () => setPlaying((now) => (now === id ? null : now))
    audio.onerror = () => setPlaying((now) => (now === id ? null : now))
    setPlaying(id)
    void audio.play().catch(() => setPlaying(null))
  }
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()
  const outOfUses = remaining !== null && remaining <= 0
  const blocked = !available || !hasLines || !editable || outOfUses

  const generate = () =>
    startTransition(async () => {
      setError(null)
      const result = await generateVoiceoverAction({ content_id: contentId, voice })
      if (!result.ok) return setError(result.error)
      router.refresh()
    })

  const Root = bare ? 'div' : Card
  return (
    <Root className="flex flex-col gap-3">
      {bare ? (
        <p className="text-sm text-muted-foreground">{t('voiceover.body')}</p>
      ) : (
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-soft text-indigo">
            <Mic aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-base">{t('voiceover.title')}</CardTitle>
            <p className="mt-0.5 text-sm text-muted-foreground">{t('voiceover.body')}</p>
          </div>
        </div>
      )}

      {current && (
        <div className="flex flex-col gap-2 rounded-xl bg-muted p-3">
          <p className="text-sm font-medium">
            {t('voiceover.current')}
            {currentVoice && <span className="font-normal text-muted-foreground"> · {currentVoice.name}</span>}
          </p>
          <audio controls src={current.url} preload="none" className="w-full" aria-label={t('voiceover.player')} />
          {current.downloadUrl && (
            <a
              href={current.downloadUrl}
              className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              <Download aria-hidden className="size-4" />
              {t('voiceover.download')}
            </a>
          )}
        </div>
      )}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">{t('voiceover.voice')}</legend>
        <div className="flex items-start gap-2 rounded-xl bg-primary-soft px-3 py-2 text-sm">
          <Star aria-hidden className="mt-0.5 size-4 shrink-0 fill-current text-primary" />
          <p>
            {t(fromLines ? 'voiceover.suggest.lines' : 'voiceover.suggest.reel', { language: languageName(language) })}
            {fromLines && language !== reelLanguage && (
              <span className="mt-1 block text-xs text-muted-foreground">
                {t('voiceover.suggest.differs', { reel: languageName(reelLanguage), language: languageName(language) })}
              </span>
            )}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">{t('voiceover.voiceHint')}</p>
        {(['female', 'male'] as const satisfies readonly VoiceGender[]).map((gender) => {
          const group = options.filter((option) => option.gender === gender)
          if (!group.length) return null
          return (
            <div key={gender} className="flex flex-col gap-2">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(`voiceover.group.${gender}`)}</p>
              <div role="radiogroup" aria-label={t(`voiceover.group.${gender}`)} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {group.map((option) => {
                  const selected = voice === option.id
                  return (
                    <div
                      key={option.id}
                      className={cn(
                        'flex items-center gap-1 rounded-xl border-2 transition',
                        selected ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:border-primary/60',
                      )}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setVoice(option.id)}
                        className="flex min-h-11 min-w-0 flex-1 flex-col items-start justify-center rounded-xl px-3 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-sm font-semibold">{option.name}</span>
                          {option.recommended && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary gradient-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                              <Star aria-hidden className="size-3 fill-current" />
                              {t('voiceover.recommended')}
                            </span>
                          )}
                        </span>
                        <span className="text-xs text-muted-foreground">{t(`voiceover.style.${option.style}`)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSample(option.id)}
                        aria-label={playing === option.id ? t('voiceover.sample.stop') : t('voiceover.sample.play', { name: option.name })}
                        className="mr-1 flex size-11 shrink-0 items-center justify-center rounded-full text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {playing === option.id ? <Square aria-hidden className="size-4 fill-current" /> : <Play aria-hidden className="size-4 fill-current" />}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </fieldset>

      {error && (
        <p role="alert" className="rounded-xl bg-destructive-soft px-3 py-2 text-sm text-destructive">
          {t(error)}
        </p>
      )}

      <Button type="button" onClick={generate} disabled={blocked || pending}>
        {pending ? <Spinner className="size-4" /> : <Mic aria-hidden className="size-4" />}
        {pending ? t('voiceover.making') : current ? t('voiceover.again') : t('voiceover.make')}
      </Button>
      <p className="text-xs text-muted-foreground">
        {!available
          ? t('voiceover.error.notConfigured')
          : !hasLines
            ? t('voiceover.needLines')
            : outOfUses
              ? t('billing.limit.voiceover')
              : remaining === null
                ? t('voiceover.costOne')
                : t('voiceover.cost', { remaining: Math.max(remaining, 0) })}
      </p>
    </Root>
  )
}
