'use client'

import { useRef, type ReactElement } from 'react'
import { VoiceButton } from '@/components/create/voice-button'
import { FormField } from '@/components/ui/form-field'
import { isLanguageCode, DEFAULT_LANGUAGE } from '@/lib/config/languages'
import { useI18n } from '@/lib/i18n/provider'

interface VoiceFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: string
  required?: boolean
  optional?: boolean
  /** The Input or Textarea (controlled by `value`). */
  children: ReactElement<Record<string, unknown>>
}

/**
 * A text answer with the microphone next to it: the owner can type or speak (the phone's own speech typing).
 * Spoken words are added after what is already written.
 */
export function VoiceField({ label, value, onChange, error, hint, required, optional, children }: VoiceFieldProps) {
  const { locale } = useI18n()
  const base = useRef('')
  return (
    <div className="flex items-start gap-2">
      <FormField label={label} error={error} hint={hint} required={required} optional={optional} className="min-w-0 flex-1">
        {children}
      </FormField>
      <VoiceButton
        className="mt-[1.625rem]"
        language={isLanguageCode(locale) ? locale : DEFAULT_LANGUAGE}
        onStart={() => {
          base.current = value.trim()
        }}
        onText={(heard) => onChange(base.current ? `${base.current} ${heard}` : heard)}
      />
    </div>
  )
}
