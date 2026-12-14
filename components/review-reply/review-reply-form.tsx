'use client'

import { Check, Copy, ExternalLink, RefreshCw, Sparkles, Star } from 'lucide-react'
import { useId, useRef, useState, useTransition } from 'react'
import { writeReviewReplyAction } from '@/app/dashboard/review-reply/actions'
import { useSpeechSupported, VoiceButton } from '@/components/create/voice-button'
import { Button, buttonVariants } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Input, Textarea } from '@/components/ui/input'
import { DraftNote } from '@/components/ui/draft-note'
import { Spinner } from '@/components/ui/spinner'
import { isLanguageCode, LANGUAGES, type LanguageCode } from '@/lib/config/languages'
import { REVIEW_NAME_MAX, REVIEW_STARS, REVIEW_TEXT_MAX } from '@/lib/config/review-reply'
import { draftKey } from '@/lib/drafts/store'
import { useDraft } from '@/lib/drafts/use-draft'
import { useI18n } from '@/lib/i18n/provider'
import { trySend } from '@/lib/net/online'
import { cn } from '@/lib/utils/cn'
import { decodeMessage } from '@/lib/validation/messages'

/*
 * "Google review ला उत्तर" (competitor features stage 10): one box for the customer's review, optional stars, and one
 * main button. The name and the reply's language are folded. The reply comes back into an editable box with Copy and
 * "Google वर उघडा"; nothing is saved, and the owner posts the reply on Google themselves.
 *
 * Speaking the review (competitor features stage 14, owner's choice 2026-12-14): where the phone's browser can turn
 * speech into text, a microphone under the box lets the owner read the review aloud instead of pasting it, in the
 * language they pick (the app's language at first). The phone's own speech typing writes the words into the box,
 * after anything already there; only the box's text goes to the server, and only when the owner taps "Write a reply".
 *
 * Net drops (competitor features stage 15): the review box is kept only for this tab (session storage, per shop), so a
 * reload brings it back but closing the tab forgets it, and it is removed once a reply is written. The customer's
 * name and the reply are not kept. With no net, "Write a reply" says so and sends nothing (no credit is used).
 */
export function ReviewReplyForm({
  draftScope,
  language,
  aiReady,
  outOfUses,
  mapsLink,
}: {
  /** The shop's id: the review box is kept per shop. */
  draftScope: string
  language: LanguageCode
  aiReady: boolean
  outOfUses: boolean
  mapsLink: string | null
}) {
  const { t, locale } = useI18n()
  const ids = { review: useId(), name: useId(), reply: useId(), speakLang: useId() }
  const draft = useDraft(draftKey('review', draftScope), { area: 'session' })
  const review = draft.value
  const setReview = draft.set
  const speech = useSpeechSupported()
  const [speakLang, setSpeakLang] = useState<LanguageCode>(isLanguageCode(locale) ? locale : language)
  const spokenAfter = useRef('')
  const [stars, setStars] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [lang, setLang] = useState<LanguageCode>(language)
  const [reply, setReply] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [pending, startTransition] = useTransition()

  const write = () => {
    if (pending) return
    if (review.trim().length < 3) {
      setError(t('reviewReply.error.short'))
      return
    }
    startTransition(async () => {
      setError(null)
      const outcome = await trySend(() => writeReviewReplyAction({ review, stars, customerName: name, language: lang }))
      if (!outcome.sent) {
        setError(t(outcome.offline ? 'offline.notSent' : 'errors.generic'))
        return
      }
      const result = outcome.value
      if (!result.ok) {
        // A field problem (too short or too long) says which; anything else uses the action's own message.
        const field = result.fieldErrors?.review
        const decoded = field ? decodeMessage(field) : null
        setError(decoded ? t(decoded.key, decoded.values) : t(result.error))
        return
      }
      setReply(result.data?.reply ?? '')
      setCopied(false)
      // The review stays in the box for "write again", but is no longer kept in the tab.
      draft.forget()
      requestAnimationFrame(() => document.getElementById(ids.reply)?.focus())
    })
  }

  const copy = async () => {
    if (!reply) return
    try {
      await navigator.clipboard.writeText(reply)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the reply stays on screen to copy by hand.
    }
  }

  const disabled = !aiReady || outOfUses || pending

  return (
    <div className="flex flex-col gap-5" data-testid="review-reply">
      <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <label htmlFor={ids.review} className="font-semibold">
          {t('reviewReply.reviewLabel')}
        </label>
        <Textarea
          id={ids.review}
          value={review}
          onChange={(e) => setReview(e.target.value)}
          rows={5}
          maxLength={REVIEW_TEXT_MAX}
          placeholder={t('reviewReply.reviewPlaceholder')}
        />
        <DraftNote hasText={review.trim() !== ''} restored={draft.restored} onDiscard={draft.discard} />
        {speech && (
          <div className="flex items-start gap-3" data-testid="review-voice">
            <VoiceButton
              language={speakLang}
              className="items-start [&>[role=alert]]:text-left"
              onStart={() => {
                spokenAfter.current = review.trim()
                setError(null)
              }}
              onText={(heard) => setReview((spokenAfter.current ? `${spokenAfter.current} ${heard}` : heard).slice(0, REVIEW_TEXT_MAX))}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-sm font-semibold">{t('reviewReply.speakLabel')}</span>
              <span id={ids.speakLang} className="text-xs text-muted-foreground">
                {t('reviewReply.speakLanguage')}
              </span>
              <div role="group" aria-labelledby={ids.speakLang} className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => (
                  <Chip key={l.code} selected={speakLang === l.code} onClick={() => setSpeakLang(l.code)} lang={l.code}>
                    {l.nativeLabel}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        )}
        <div role="group" aria-label={t('reviewReply.starsLabel')} className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{t('reviewReply.starsLabel')}</span>
          <div className="grid grid-cols-5 gap-1.5">
            {REVIEW_STARS.map((n) => (
              <Chip
                key={n}
                selected={stars === n}
                onClick={() => setStars(stars === n ? null : n)}
                aria-label={t('reviewReply.stars', { count: n })}
                className="justify-center gap-1 px-0"
              >
                {n}
                <Star aria-hidden className="size-4 fill-current" />
              </Chip>
            ))}
          </div>
        </div>
        <details className="group rounded-2xl border border-border px-3 py-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-primary">{t('reviewReply.more')}</summary>
          <div className="flex flex-col gap-3 pb-3">
            <label htmlFor={ids.name} className="text-sm font-semibold">
              {t('reviewReply.nameLabel')}
            </label>
            <Input id={ids.name} value={name} onChange={(e) => setName(e.target.value)} maxLength={REVIEW_NAME_MAX} autoComplete="off" />
            <div role="group" aria-label={t('reviewReply.languageLabel')} className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{t('reviewReply.languageLabel')}</span>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => (
                  <Chip key={l.code} selected={lang === l.code} onClick={() => setLang(l.code)} lang={l.code}>
                    {l.nativeLabel}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </details>
        {error && (
          <p role="alert" className="rounded-xl bg-destructive-soft px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        {!aiReady ? (
          <p role="status" className="rounded-2xl bg-muted px-3 py-2 text-sm font-medium">
            {t('common.comingSoon')}
          </p>
        ) : outOfUses ? (
          <p role="status" className="rounded-2xl bg-accent-soft px-3 py-2 text-sm font-semibold text-foreground">
            {t('reviewReply.noUses')}
          </p>
        ) : null}
        <button type="button" onClick={write} disabled={disabled} className={cn(buttonVariants({ variant: 'accent', size: 'xl' }), 'w-full rounded-2xl disabled:opacity-60')}>
          {pending ? <Spinner className="size-5" /> : reply ? <RefreshCw aria-hidden className="size-5" /> : <Sparkles aria-hidden className="size-5" />}
          {pending ? t('reviewReply.writing') : t(reply ? 'reviewReply.again' : 'reviewReply.write')}
        </button>
        <p className="text-center text-xs text-muted-foreground">{t('reviewReply.cost')}</p>
      </section>

      {reply !== null && (
        <section aria-labelledby={`${ids.reply}-title`} className="flex flex-col gap-3 rounded-3xl border border-primary/40 bg-primary-soft p-4">
          <h2 id={`${ids.reply}-title`} className="font-display text-lg font-bold">
            {t('reviewReply.replyTitle')}
          </h2>
          <label htmlFor={ids.reply} className="text-sm text-muted-foreground">
            {t('reviewReply.replyHint')}
          </label>
          <Textarea id={ids.reply} value={reply} onChange={(e) => setReply(e.target.value)} rows={6} maxLength={4000} className="bg-card" />
          <div className={cn('grid gap-3', mapsLink ? 'grid-cols-2' : 'grid-cols-1')}>
            <Button size="lg" className="w-full rounded-2xl px-3" onClick={copy}>
              {copied ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
              <span aria-live="polite">{copied ? t('ai.copied') : t('ai.copy')}</span>
            </Button>
            {mapsLink && (
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl px-3')}
              >
                <ExternalLink aria-hidden className="size-5" />
                {t('reviewReply.openGoogle')}
              </a>
            )}
          </div>
          <ol className="list-decimal ps-5 text-sm text-muted-foreground">
            <li>{t('reviewReply.step1')}</li>
            <li>{t('reviewReply.step2')}</li>
            <li>{t('reviewReply.step3')}</li>
          </ol>
        </section>
      )}
    </div>
  )
}
