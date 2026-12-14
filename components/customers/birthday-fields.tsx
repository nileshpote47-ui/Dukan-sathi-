'use client'

import { useId } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { Select } from '@/components/ui/input'
import { monthNames } from '@/lib/customers/birthdays'
import { useI18n } from '@/lib/i18n/provider'
import { intlLocale } from '@/lib/utils/datetime'
import { decodeMessage } from '@/lib/validation/messages'

/**
 * A customer's birthday (competitor features stage 4): a day picker and a month picker, both optional together. No
 * year is asked (owner's decision 2026-12-12). The server and the database check the date again.
 */
export function BirthdayFields({
  day,
  month,
  error,
}: {
  day: UseFormRegisterReturn
  month: UseFormRegisterReturn
  /** Encoded validation message for either picker (e.g. 31 April). */
  error?: string
}) {
  const { t, locale } = useI18n()
  const id = useId()
  const months = monthNames(intlLocale(locale))
  const decoded = error ? decodeMessage(error) : null
  return (
    <fieldset className="flex flex-col gap-1.5" aria-describedby={`${id}-hint${decoded ? ` ${id}-error` : ''}`}>
      <legend className="mb-1.5 text-sm font-semibold">{t('customers.bday.label')}</legend>
      <div className="grid grid-cols-[5.5rem_1fr] gap-2">
        <label className="sr-only" htmlFor={`${id}-day`}>
          {t('customers.bday.day')}
        </label>
        <Select id={`${id}-day`} aria-invalid={decoded ? true : undefined} {...day}>
          <option value="">{t('customers.bday.day')}</option>
          {Array.from({ length: 31 }, (_, i) => (
            <option key={i + 1} value={String(i + 1)}>
              {i + 1}
            </option>
          ))}
        </Select>
        <label className="sr-only" htmlFor={`${id}-month`}>
          {t('customers.bday.month')}
        </label>
        <Select id={`${id}-month`} aria-invalid={decoded ? true : undefined} {...month}>
          <option value="">{t('customers.bday.month')}</option>
          {months.map((name, i) => (
            <option key={name} value={String(i + 1)}>
              {name}
            </option>
          ))}
        </Select>
      </div>
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {t('customers.bday.noYear')}
      </p>
      {decoded && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {t(decoded.key, decoded.values)}
        </p>
      )}
    </fieldset>
  )
}
