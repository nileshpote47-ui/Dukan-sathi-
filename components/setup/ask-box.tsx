'use client'

import { MessageCircleQuestion, Send, Sparkles } from 'lucide-react'
import { useId, useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { SETUP_QUESTION_MAX_CHARS, type SetupQuestionTopic } from '@/lib/config/setup'
import { useI18n } from '@/lib/i18n/provider'
import { decodeMessage } from '@/lib/validation/messages'
import { askSetupQuestionAction } from '@/app/dashboard/setup/actions'

/**
 * "मला समजलं नाही, विचारा": the owner types (or speaks with the phone keyboard) what they did not understand and gets a
 * short, simple answer about this step. Only on this tap; 10 a day per shop. Never asks for passwords or codes.
 */
export function AskBox({ topic, available }: { topic: SetupQuestionTopic; available: boolean }) {
  const { t } = useI18n()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const ask = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    start(async () => {
      const result = await askSetupQuestionAction({ topic, question })
      if (result.ok && result.data) {
        setAnswer(result.data.answer)
        setRemaining(result.data.remaining)
      } else if (!result.ok) {
        const field = result.fieldErrors?.question
        if (field) {
          const { key, values } = decodeMessage(field)
          setError(t(key, values))
        } else setError(t(result.error))
      }
    })
  }

  if (!open) {
    return (
      <Button variant="secondary" size="lg" fullWidth className="rounded-2xl" onClick={() => setOpen(true)}>
        <MessageCircleQuestion aria-hidden className="size-5 text-primary" />
        {t('setup.ask.open')}
      </Button>
    )
  }

  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-3 rounded-3xl border-2 border-primary/25 bg-card p-4 shadow-card">
      <h2 id={`${id}-title`} className="flex items-center gap-2 font-display text-lg font-bold">
        <MessageCircleQuestion aria-hidden className="size-5 text-primary" />
        {t('setup.ask.title')}
      </h2>
      {!available ? (
        <p className="rounded-2xl bg-muted p-3 text-sm text-muted-foreground">{t('setup.ask.unavailable')}</p>
      ) : (
        <form onSubmit={ask} className="flex flex-col gap-3" noValidate>
          <label htmlFor={`${id}-q`} className="text-sm font-semibold">
            {t('setup.ask.label')}
          </label>
          <Textarea
            id={`${id}-q`}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={3}
            maxLength={SETUP_QUESTION_MAX_CHARS}
            placeholder={t('setup.ask.placeholder')}
            aria-describedby={`${id}-note`}
          />
          <p id={`${id}-note`} className="text-xs text-muted-foreground">
            {t('setup.ask.safety')}
          </p>
          <Button type="submit" size="lg" fullWidth className="rounded-2xl" loading={pending} disabled={question.trim().length < 3}>
            <Send aria-hidden className="size-5" />
            {t('setup.ask.send')}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="rounded-2xl bg-destructive-soft p-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      {answer && (
        <div role="status" className="flex flex-col gap-2 rounded-2xl bg-primary-soft/60 p-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
            <Sparkles aria-hidden className="size-4" />
            {t('setup.ask.answerTitle')}
          </p>
          <p className="text-base leading-relaxed whitespace-pre-line">{answer}</p>
          <p className="text-xs text-muted-foreground">{t('setup.ask.check')}</p>
          {remaining !== null && <p className="text-xs text-muted-foreground">{t('setup.ask.remaining', { n: remaining })}</p>}
        </div>
      )}
    </section>
  )
}
