'use client'

import { Sparkles, Undo2 } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { useI18n } from '@/lib/i18n/provider'
import type { StepLinks } from '@/lib/profile/journey'
import { profileDescriptionSchema } from '@/lib/validation/profile'
import { polishDescriptionAction, saveDescriptionStep } from '@/app/profile/actions'
import { StepShell } from './step-shell'
import { useStepSave } from './use-step-save'
import { VoiceField } from './voice-field'

const HELP_MIN = 10

/**
 * Step 7: two or three lines about the shop in the owner's own words (typed or spoken). "लिहायला मदत करा" tidies
 * those words on an explicit tap (one AI writing credit); the result comes back into the box to check — it is
 * saved only with "पुढे", and the owner's own version can be brought back.
 */
export function DescriptionStep({ links, initial, aiAvailable }: { links: StepLinks; initial: string; aiAvailable: boolean }) {
  const { t } = useI18n()
  const [text, setText] = useState(initial)
  const [before, setBefore] = useState<string | null>(null)
  const [helping, startHelp] = useTransition()
  const [helpError, setHelpError] = useState<string | null>(null)
  const step = useStepSave()

  const submit = () => {
    const values = { description: text }
    if (!step.check(profileDescriptionSchema, values)) return
    step.save(() => saveDescriptionStep(values), links.nextHref)
  }

  const help = () => {
    setHelpError(null)
    const own = text
    startHelp(async () => {
      const result = await polishDescriptionAction({ description: own })
      if (result.ok && result.data) {
        setBefore(own)
        setText(result.data.description)
      } else if (!result.ok) {
        setHelpError(t(result.fieldErrors ? 'profile.description.needMore' : result.error))
      }
    })
  }

  const enough = text.trim().length >= HELP_MIN

  return (
    <StepShell
      links={links}
      title={t('profile.description.title')}
      help={t('profile.description.help')}
      onSubmit={submit}
      pending={step.pending || helping}
      error={step.error}
    >
      <VoiceField label={t('field.description')} value={text} onChange={setText} error={step.fieldErrors.description}>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={t('profile.description.placeholder')} maxLength={1000} rows={5} />
      </VoiceField>

      {aiAvailable && (
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={help} loading={helping} disabled={!enough || step.pending}>
              <Sparkles aria-hidden className="size-4 text-accent-foreground" />
              {t('profile.description.helpWrite')}
            </Button>
            {before !== null && !helping && (
              <Button
                variant="ghost"
                onClick={() => {
                  setText(before)
                  setBefore(null)
                }}
              >
                <Undo2 aria-hidden className="size-4" />
                {t('profile.description.undo')}
              </Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{enough ? t('profile.description.helpHint') : t('profile.description.needMore')}</p>
          <p role="status" className="text-sm font-medium text-success">
            {before !== null && !helping ? t('profile.description.polished') : ''}
          </p>
          {helpError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {helpError}
            </p>
          )}
        </div>
      )}
    </StepShell>
  )
}
