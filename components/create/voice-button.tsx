'use client'

import { Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { SPEECH_LANGS, type LanguageCode } from '@/lib/config/languages'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'

/*
 * Voice typing (dashboard redesign, owner's request 2026-12-06): the owner taps the microphone and speaks in
 * Marathi, Hindi or English; the phone's own speech recognition (Web Speech API) turns it into text in the box.
 * Nothing is recorded or sent to Dukaan Sathi: only the words that appear in the box, and only when the owner
 * taps "Make it" / "Send". Phones whose browser cannot do this simply do not show the button.
 */

interface RecognitionResult {
  readonly isFinal: boolean
  readonly 0: { readonly transcript: string }
}
interface RecognitionEvent {
  readonly results: ArrayLike<RecognitionResult>
}
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionConstructor = new () => Recognition

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

const noSubscribe = () => () => {}

/** Whether this phone's browser can turn speech into text (the microphone button shows only then). */
export function useSpeechSupported(): boolean {
  return useSyncExternalStore(noSubscribe, () => recognitionConstructor() !== null, () => false)
}

export function VoiceButton({
  language,
  onStart,
  onText,
  className,
}: {
  language: LanguageCode
  /** Listening started (the text box keeps what was already typed). */
  onStart?: () => void
  /** Everything heard in this turn so far (updates while the owner speaks). */
  onText: (transcript: string) => void
  className?: string
}) {
  const { t } = useI18n()
  const supported = useSpeechSupported()
  const [listening, setListening] = useState(false)
  const [failed, setFailed] = useState(false)
  const recognition = useRef<Recognition | null>(null)

  // Stop listening when the button goes away.
  useEffect(() => () => recognition.current?.abort(), [])

  if (!supported) return null

  const start = () => {
    const Ctor = recognitionConstructor()
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = SPEECH_LANGS[language]
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1
    rec.onresult = (event) => {
      const heard = Array.from(event.results, (result) => result[0].transcript).join(' ').replace(/\s+/g, ' ').trim()
      if (heard) onText(heard)
    }
    rec.onerror = (event) => {
      if (event.error !== 'aborted') setFailed(true)
    }
    rec.onend = () => {
      setListening(false)
      recognition.current = null
    }
    setFailed(false)
    onStart?.()
    recognition.current = rec
    try {
      rec.start()
      setListening(true)
    } catch {
      setFailed(true)
      recognition.current = null
    }
  }

  const stop = () => recognition.current?.stop()

  return (
    <span className={cn('flex flex-col items-end gap-1', className)}>
      <button
        type="button"
        onClick={listening ? stop : start}
        aria-pressed={listening}
        aria-label={listening ? t('composer.stopSpeaking') : t('composer.speak')}
        title={listening ? t('composer.stopSpeaking') : t('composer.speak')}
        className={cn(
          'relative inline-flex size-12 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          listening ? 'bg-destructive text-white shadow-lg' : 'bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground',
        )}
      >
        {listening && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-destructive/40" />}
        {listening ? <Square aria-hidden className="relative size-5 fill-current" /> : <Mic aria-hidden className="size-6" />}
      </button>
      <span aria-live="polite" className={cn('text-xs font-medium', listening ? 'text-destructive' : 'sr-only')}>
        {listening ? t('composer.listening') : ''}
      </span>
      {failed && (
        <span role="alert" className="max-w-56 text-right text-xs text-destructive">
          {t('composer.voiceError')}
        </span>
      )}
    </span>
  )
}
