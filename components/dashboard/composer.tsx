'use client'

import { ArrowRight, CalendarHeart, ChevronDown, Lightbulb, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useId, useRef, useState, useTransition } from 'react'
import { quickCreateWithAI } from '@/app/dashboard/content/ai-actions'
import { VoiceButton } from '@/components/create/voice-button'
import { Spinner } from '@/components/ui/spinner'
import { DraftNote } from '@/components/ui/draft-note'
import { useToast } from '@/components/ui/toast'
import { TONE_TEXT, TONE_TILE } from '@/components/ui/tone'
import {
  CONTENT_TYPE_ICONS,
  CONTENT_TYPE_TONES,
  QUICK_CREATE_BRIEF_MAX,
  QUICK_CREATE_EXAMPLES,
  QUICK_CREATE_TYPES,
  type QuickCreateType,
} from '@/lib/config/content'
import { LANGUAGES, type LanguageCode } from '@/lib/config/languages'
import { draftKey } from '@/lib/drafts/store'
import { useDraft } from '@/lib/drafts/use-draft'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { trySend } from '@/lib/net/online'
import { cn } from '@/lib/utils/cn'

/** One "Ideas for today" card, already translated on the server. */
export interface ComposerIdea {
  id: string
  festival: boolean
  title: string
  badge: string
  brief: string
  type: QuickCreateType
}

/*
 * Dashboard composer: "What shall we make today: a reel, a poster or a WhatsApp status?". The owner writes one sentence (or taps
 * an example), picks what it becomes and the language, and one tap creates the draft with AI
 * copy. AI runs only on this explicit tap; the server checks plan and burst limits.
 *
 * The box's words are kept on this phone while the owner writes (competitor features stage 15), per shop, so a dropped
 * net or a reload does not lose them; they are removed once the draft is made. With no net, "Make it" says so and sends
 * nothing (no credit is used).
 */
export function Composer({
  draftScope,
  defaultLanguage,
  remaining,
  aiReady,
  ideas = [],
  initialBrief = '',
  initialType = 'POST',
  afterForm,
}: {
  /** The shop's id: the box's words are kept on this phone per shop. */
  draftScope: string
  /** Prefilled from Home ("Edit" on today's idea); wins over words kept from an earlier visit. */
  initialBrief?: string
  initialType?: QuickCreateType
  defaultLanguage: LanguageCode
  /** AI text generations left this month (null when the plan has no metered limit data). */
  remaining: number | null
  aiReady: boolean
  ideas?: ComposerIdea[]
  /** Shown between the writing box and today's ideas (Create: the link to the drafts screen). */
  afterForm?: ReactNode
}) {
  const { t } = useI18n()
  const router = useRouter()
  const toast = useToast()
  const ids = { brief: useId(), hint: useId(), error: useId(), ideas: useId(), options: useId() }
  const draft = useDraft(draftKey('create', draftScope), { initial: initialBrief, preferInitial: true })
  const brief = draft.value
  const setBrief = draft.set
  const [type, setType] = useState<QuickCreateType>(initialType)
  const [language, setLanguage] = useState<LanguageCode>(defaultLanguage)
  // Type and language are folded under one "Change" row (Phase 10, Stage F): most owners keep the defaults.
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [error, setError] = useState<{
    key: MessageKey
    draftId?: string
  } | null>(null)
  const [pending, startTransition] = useTransition()
  const briefRef = useRef<HTMLTextAreaElement>(null)
  // Voice typing adds to what is already in the box.
  const spokenBase = useRef('')
  const applyIdea = (idea: ComposerIdea) => {
    setBrief(idea.brief)
    setType(idea.type)
    setError(null)
    briefRef.current?.focus({ preventScroll: true })
    briefRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const outOfUses = remaining !== null && remaining <= 0
  const tooShort = brief.trim().length < 5

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (pending) return
    // "Make it" stays tappable: with nothing written yet, it says what to do and puts the cursor in the box.
    if (tooShort) {
      setError({ key: 'composer.needWords' })
      briefRef.current?.focus()
      return
    }
    setError(null)
    startTransition(async () => {
      const outcome = await trySend(() =>
        quickCreateWithAI({
          brief,
          content_type: type,
          language,
        }),
      )
      if (!outcome.sent) return setError({ key: outcome.offline ? 'offline.notSent' : 'errors.generic' })
      const result = outcome.value
      if (!result.ok) return setError({ key: result.error })
      const { id, aiError } = result.data!
      if (aiError) return setError({ key: aiError, draftId: id })
      // The new draft opens at the top of the drafts screen, with its chat ready for changes.
      draft.clear()
      toast.success(t('composer.created'))
      router.push(`/dashboard/create/drafts?draft=${id}#draft-${id}`)
    })
  }

  const TypeIcon = CONTENT_TYPE_ICONS[type]
  const languageLabel = LANGUAGES.find((lang) => lang.code === language)?.nativeLabel ?? language

  const ideasSection =
    ideas.length > 0 ? (
      <section aria-labelledby={ids.ideas}>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2 id={ids.ideas} className="flex items-center gap-1.5 font-display text-lg font-bold">
            <Lightbulb aria-hidden className="size-5 text-accent" />
            {t('ideas.title')}
          </h2>
          <p className="hidden text-xs text-muted-foreground sm:block">{t('ideas.subtitle')}</p>
        </div>
        <ul className="flex snap-x gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
          {ideas.map((idea) => {
            const Icon = idea.festival ? CalendarHeart : CONTENT_TYPE_ICONS[idea.type]
            return (
              <li key={idea.id} className="w-60 shrink-0 snap-start sm:w-auto">
                <button
                  type="button"
                  onClick={() => applyIdea(idea)}
                  className={cn(
                    'flex h-full w-full flex-col gap-1.5 rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring',
                    idea.festival
                      ? 'border-accent/50 bg-accent-soft hover:border-accent'
                      : 'border-border bg-card shadow-card hover:border-primary/60',
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                        idea.festival ? 'bg-card text-accent-foreground' : TONE_TILE[CONTENT_TYPE_TONES[idea.type]],
                      )}
                    >
                      <Icon aria-hidden className="size-3.5" />
                      {idea.badge}
                    </span>
                    <span className="text-xs text-muted-foreground">{t(`contentType.${idea.type}` as MessageKey)}</span>
                  </span>
                  <span className="font-semibold">{idea.title}</span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">{idea.brief}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    ) : null

  return (
    <>
      <form
        onSubmit={submit}
        aria-describedby={ids.hint}
        className="gradient-border flex flex-col gap-4 rounded-3xl border-2 bg-card p-4 shadow-[0_18px_40px_-22px_var(--primary-glow)] transition focus-within:shadow-[0_22px_48px_-18px_var(--primary-glow)] sm:p-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <label htmlFor={ids.brief} className="font-display text-lg font-bold">
              {t('composer.label')}
            </label>
            <textarea
              id={ids.brief}
              ref={briefRef}
              value={brief}
              onChange={(e) => {
                setBrief(e.target.value)
                // The "write first" note goes away as soon as there are enough words.
                if (error?.key === 'composer.needWords' && e.target.value.trim().length >= 5) setError(null)
              }}
              aria-invalid={error?.key === 'composer.needWords' || undefined}
              aria-describedby={error?.key === 'composer.needWords' ? ids.error : undefined}
              maxLength={QUICK_CREATE_BRIEF_MAX}
              rows={3}
              placeholder={t('composer.placeholder')}
              className="min-h-20 w-full resize-none rounded-lg bg-transparent text-lg leading-relaxed placeholder:text-muted-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            />
            {error?.key === 'composer.needWords' && (
              <p id={ids.error} role="alert" className="text-sm font-medium text-destructive">
                {t(error.key)}
              </p>
            )}
            <DraftNote hasText={brief.trim() !== ''} restored={draft.restored} onDiscard={draft.discard} />
          </div>
          <VoiceButton
            language={language}
            onStart={() => (spokenBase.current = brief)}
            onText={(heard) => {
              const next = [spokenBase.current.trim(), heard].filter(Boolean).join(' ').slice(0, QUICK_CREATE_BRIEF_MAX)
              setBrief(next)
              if (error?.key === 'composer.needWords' && next.trim().length >= 5) setError(null)
            }}
          />
        </div>

        {/* Examples fill an empty box; once the owner writes, they step aside. */}
        {brief.trim() === '' && (
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('composer.examples')}>
            {QUICK_CREATE_EXAMPLES.map((example) => (
              <button
                key={example.key}
                type="button"
                onClick={() => {
                  setBrief(t(`composer.example.${example.key}` as MessageKey))
                  setType(example.type)
                  setError(null)
                }}
                className="min-h-11 rounded-full border border-border bg-muted px-3.5 text-sm font-medium transition hover:border-primary active:border-primary active:bg-primary-soft focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t(`composer.chip.${example.key}` as MessageKey)}
              </button>
            ))}
          </div>
        )}

        <div className="rounded-2xl border border-border">
          <button
            type="button"
            aria-expanded={optionsOpen}
            aria-controls={ids.options}
            onClick={() => setOptionsOpen((open) => !open)}
            className="flex min-h-12 w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm transition-colors active:bg-muted/70 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <TypeIcon aria-hidden className={cn('size-5 shrink-0', TONE_TEXT[CONTENT_TYPE_TONES[type]])} />
            {/* Small label on top, the choice under it on one line: never an awkward two-line wrap in any language. */}
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted-foreground">{t('composer.makeAs')}</span>
              <span className="block truncate font-semibold">
                {t(`contentType.${type}` as MessageKey)} · {languageLabel}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary">
              {t('common.change')}
              <ChevronDown aria-hidden className={cn('size-4 transition', optionsOpen && 'rotate-180')} />
            </span>
          </button>
          {optionsOpen && (
            <div id={ids.options} className="flex flex-col gap-4 border-t border-border p-3">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-semibold">{t('composer.makeAs')}</legend>
                <div className="flex flex-wrap gap-2">
                  {QUICK_CREATE_TYPES.map((value) => {
                    const Icon = CONTENT_TYPE_ICONS[value]
                    const on = type === value
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setType(value)}
                        className={cn(
                          'inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-3.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-ring',
                          on ? 'border-primary bg-primary-soft font-semibold' : 'border-border bg-card hover:border-primary',
                        )}
                      >
                        <Icon aria-hidden className={cn('size-4', TONE_TEXT[CONTENT_TYPE_TONES[value]])} />
                        {t(`contentType.${value}` as MessageKey)}
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-semibold">{t('composer.language')}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGES.map((lang) => {
                    const on = language === lang.code
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        lang={lang.code}
                        aria-pressed={on}
                        onClick={() => setLanguage(lang.code)}
                        className={cn(
                          'flex min-h-14 flex-col items-start justify-center rounded-2xl border-2 px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-ring',
                          on ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:border-primary/60',
                        )}
                      >
                        <span className="font-semibold">{lang.nativeLabel}</span>
                        <span className="text-xs text-muted-foreground">{lang.sample}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            </div>
          )}
        </div>

        {error && error.key !== 'composer.needWords' && (
          <p id={ids.error} role="alert" className="rounded-xl bg-destructive-soft px-3 py-2 text-sm text-destructive">
            {t(error.key)}{' '}
            {error.draftId && (
              <Link href={`/dashboard/content/${error.draftId}`} className="font-semibold underline underline-offset-2">
                {t('composer.openDraft')}
              </Link>
            )}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="submit"
            disabled={!aiReady || outOfUses || pending}
            aria-describedby={error ? ids.error : undefined}
            className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent gradient-accent px-6 text-lg font-semibold text-accent-ink shadow-accent transition hover:brightness-105 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          >
            {pending ? (
              <>
                <Spinner className="size-5" />
                {t('composer.making')}
              </>
            ) : (
              <>
                {t('composer.make')}
                <ArrowRight aria-hidden className="size-5" />
              </>
            )}
          </button>
          <p id={ids.hint} className="flex items-center justify-center gap-1.5 text-center text-sm text-muted-foreground">
            <Sparkles aria-hidden className="size-4 shrink-0 text-primary" />
            {!aiReady ? t('ai.error.notConfigured') : outOfUses ? t('composer.cost', { remaining: 0 }) : t('composer.costOne')}
          </p>
        </div>
      </form>
      {afterForm}
      {ideasSection}
    </>
  )
}
