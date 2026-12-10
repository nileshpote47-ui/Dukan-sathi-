'use client'

import { ArrowUpRight, ImageIcon, MessageSquareText, SendHorizontal, Sparkles, Undo2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useRef, useState, useTransition } from 'react'
import { reviseDraftAction, saveContentCopy } from '@/app/dashboard/content/ai-actions'
import { ContentTypeBadge } from '@/components/content/content-badges'
import { Button, buttonVariants } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { AI_INSTRUCTIONS_MAX } from '@/lib/config/ai'
import { LANGUAGES } from '@/lib/config/languages'
import type { DraftCardData } from '@/lib/data/drafts'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'
import type { ActionResult } from '@/lib/validation/result'
import type { AIContentResponse } from '@/services/ai/types'
import { VoiceButton } from './voice-button'

type YouEntry = { id: number; from: 'you'; text: string }
type SathiEntry = { id: number; from: 'sathi'; key: MessageKey; previous?: AIContentResponse | null; undone?: boolean }
type ChatEntry = YouEntry | SathiEntry
type NewEntry = Omit<YouEntry, 'id'> | Omit<SathiEntry, 'id'>

const QUICK: MessageKey[] = ['chat.quick.shorter', 'chat.quick.friendlier', 'chat.quick.festival', 'chat.quick.visit']

/** The text a draft would go out with, for the card (headline separately). */
function draftText(copy: AIContentResponse): string {
  return copy.short_text || copy.primary_text || copy.reel_hook || copy.slide_points || copy.reel_script || ''
}

const join = (base: string, heard: string) => [base.trim(), heard].filter(Boolean).join(' ')

/**
 * Create › one draft (dashboard redesign, owner's request 2026-12-06): its saved text, and below it a chat:
 * the owner writes or says what should change ("make it shorter"), the AI rewrites the draft's text (saved in
 * the database, so it is the same on every phone) and the owner can undo it. Each message uses one AI post.
 */
export function DraftCard({ draft, highlight, aiReady, remaining }: { draft: DraftCardData; highlight: boolean; aiReady: boolean; remaining: number | null }) {
  const { t } = useI18n()
  const router = useRouter()
  const ids = { title: useId(), chat: useId(), input: useId(), error: useId() }
  const [copy, setCopy] = useState(draft.copy)
  const [chatOpen, setChatOpen] = useState(highlight)
  const [message, setMessage] = useState('')
  const [thread, setThread] = useState<ChatEntry[]>([])
  const [error, setError] = useState<MessageKey | null>(null)
  // `working` covers only the AI/save call; the page refresh after it runs in the background,
  // so "Done" never shows next to "Changing…".
  const [working, setWorking] = useState(false)
  const [, startTransition] = useTransition()
  const spokenBase = useRef('')
  const nextId = useRef(0)
  const outOfUses = remaining !== null && remaining <= 0
  const canSend = aiReady && !outOfUses && !working
  const language = LANGUAGES.find((l) => l.code === draft.language)

  const add = (entry: NewEntry) => setThread((prev) => [...prev, { ...entry, id: nextId.current++ } as ChatEntry])

  const send = (text: string) => {
    const words = text.trim()
    if (words.length < 2) return setError('chat.error.empty')
    if (!canSend) return
    setError(null)
    add({ from: 'you', text: words })
    setMessage('')
    setWorking(true)
    startTransition(async () => {
      const result = await reviseDraftAction({ id: draft.id, message: words }).catch(
        (): ActionResult<{ copy: AIContentResponse; previous: AIContentResponse | null }> => ({ ok: false, error: 'ai.error.failed' }),
      )
      setWorking(false)
      if (!result.ok) return setError(result.error)
      setCopy(result.data!.copy)
      add({ from: 'sathi', key: 'chat.done', previous: result.data!.previous })
      router.refresh()
    })
  }

  const undo = (entry: SathiEntry) => {
    setWorking(true)
    startTransition(async () => {
      const previous = entry.previous ?? null
      const result = await saveContentCopy({ id: draft.id, copy: previous, regenerated: false }).catch((): ActionResult => ({ ok: false, error: 'errors.saveFailed' }))
      setWorking(false)
      if (!result.ok) return setError(result.error)
      setError(null)
      setCopy(previous)
      setThread((prev) => prev.map((e) => (e.id === entry.id ? { ...e, undone: true } : e)))
      add({ from: 'sathi', key: 'chat.undone' })
      router.refresh()
    })
  }

  return (
    <article
      id={`draft-${draft.id}`}
      aria-labelledby={ids.title}
      className={cn(
        'scroll-mt-24 overflow-hidden rounded-3xl border bg-card shadow-card',
        highlight ? 'border-primary ring-2 ring-primary/30' : 'border-border',
      )}
    >
      <div className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <ContentTypeBadge type={draft.contentType} t={t} />
          {highlight && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-foreground">
              <Sparkles aria-hidden className="size-3.5" />
              {t('drafts.new')}
            </span>
          )}
          {language && <span className="ml-auto text-xs font-medium text-muted-foreground">{language.nativeLabel}</span>}
        </div>
        <h2 id={ids.title} className="mt-2 font-display text-lg leading-snug font-bold break-words">
          {draft.title}
        </h2>
        <div aria-live="polite" className="mt-2 rounded-2xl bg-muted/60 p-3 text-sm">
          {copy ? (
            <>
              {copy.headline && <p className="font-semibold break-words">{copy.headline}</p>}
              <p className="mt-1 line-clamp-5 whitespace-pre-line break-words text-foreground/90">{draftText(copy)}</p>
            </>
          ) : (
            <>
              {draft.description && <p className="line-clamp-3 break-words">{draft.description}</p>}
              <p className="mt-1 text-muted-foreground">{t('drafts.noText')}</p>
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={`/dashboard/content/${draft.id}`} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            <ArrowUpRight aria-hidden className="size-4" />
            {t('drafts.open')}
          </Link>
          <Link href={`/dashboard/content/${draft.id}/poster`} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            <ImageIcon aria-hidden className="size-4" />
            {t('media.createPoster')}
          </Link>
          <Button type="button" variant={chatOpen ? 'ghost' : 'secondary'} size="sm" aria-expanded={chatOpen} aria-controls={ids.chat} onClick={() => setChatOpen((v) => !v)}>
            <MessageSquareText aria-hidden className="size-4" />
            {t('chat.title')}
          </Button>
        </div>
      </div>

      {chatOpen && (
        <div id={ids.chat} className="flex flex-col gap-3 border-t border-border bg-muted/30 p-4">
          {thread.length > 0 && (
            <ol aria-label={t('chat.title')} className="flex flex-col gap-2">
              {thread.map((entry) =>
                entry.from === 'you' ? (
                  <li key={entry.id} className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-3 py-2 text-sm text-primary-foreground">
                    <span className="sr-only">{t('chat.you')}: </span>
                    {entry.text}
                  </li>
                ) : (
                  <li key={entry.id} className="flex max-w-[85%] flex-col items-start gap-1 self-start rounded-2xl rounded-bl-md border border-border bg-card px-3 py-2 text-sm">
                    <span className="text-xs font-semibold text-primary">{t('app.name')}</span>
                    <span>{t(entry.key)}</span>
                    {entry.key === 'chat.done' && !entry.undone && (
                      <button
                        type="button"
                        onClick={() => undo(entry)}
                        disabled={working}
                        className="-ml-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm font-semibold text-primary hover:underline disabled:opacity-50"
                      >
                        <Undo2 aria-hidden className="size-4" />
                        {t('chat.undo')}
                      </button>
                    )}
                  </li>
                ),
              )}
              {working && (
                <li className="self-start rounded-2xl rounded-bl-md border border-border bg-card px-3 py-2 text-sm text-muted-foreground" aria-live="polite">
                  {t('chat.sending')}
                </li>
              )}
            </ol>
          )}

          <div className="flex flex-wrap gap-2" role="group" aria-label={t('chat.quick')}>
            {QUICK.map((key) => (
              <button
                key={key}
                type="button"
                disabled={!canSend}
                onClick={() => send(t(key))}
                className="min-h-11 rounded-full border border-border bg-card px-3.5 text-sm font-medium transition hover:border-primary focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
              >
                {t(key)}
              </button>
            ))}
          </div>

          <form
            className="flex flex-col gap-1"
            onSubmit={(e) => {
              e.preventDefault()
              send(message)
            }}
          >
            <label htmlFor={ids.input} className="text-sm font-semibold">
              {t('chat.label')}
            </label>
            <div className="flex items-start gap-2">
              <Textarea
                id={ids.input}
                rows={2}
                value={message}
                maxLength={AI_INSTRUCTIONS_MAX}
                placeholder={t('chat.placeholder')}
                aria-describedby={error ? ids.error : undefined}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    send(message)
                  }
                }}
                className="min-h-12 flex-1 resize-none"
              />
              <VoiceButton
                language={draft.language}
                onStart={() => (spokenBase.current = message)}
                onText={(heard) => setMessage(join(spokenBase.current, heard).slice(0, AI_INSTRUCTIONS_MAX))}
              />
              <Button type="submit" size="lg" className="size-12 shrink-0 rounded-full p-0" aria-label={t('chat.send')} title={t('chat.send')} disabled={!canSend || message.trim().length < 2} loading={working}>
                {!working && <SendHorizontal aria-hidden className="size-5" />}
              </Button>
            </div>
          </form>
          {error && (
            <p id={ids.error} role="alert" className="rounded-xl bg-destructive-soft px-3 py-2 text-sm text-destructive">
              {t(error)}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {!aiReady ? t('ai.error.notConfigured') : outOfUses ? t('composer.cost', { remaining: 0 }) : t('chat.cost')}
          </p>
        </div>
      )}
    </article>
  )
}
