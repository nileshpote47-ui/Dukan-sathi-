'use client'

import { useState, type SelectHTMLAttributes } from 'react'
import { FormField } from '@/components/ui/form-field'
import { Input, Select } from '@/components/ui/input'
import { DEFAULT_LANGUAGE, isLanguageCode } from '@/lib/config/languages'
import { DEFAULT_STATE, DISTRICTS_BY_STATE, INDIAN_STATES, placeLabel, type Place } from '@/lib/config/places'
import { useI18n } from '@/lib/i18n/provider'
import type { StepLinks } from '@/lib/profile/journey'
import { locationStepSchema } from '@/lib/validation/business'
import { saveAddressStep } from '@/app/profile/actions'
import { StepShell } from './step-shell'
import { useStepSave } from './use-step-save'
import { VoiceField } from './voice-field'

export interface AddressValues {
  state: string
  district: string
  taluka: string
  village: string
  pincode: string
  address_line: string
}

interface PlaceSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> {
  places: readonly Place[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

/** A pick-list that still shows an older free-text answer that is not in the list. Passes id/aria from FormField on. */
function PlaceSelect({ places, value, onChange, placeholder, ...props }: PlaceSelectProps) {
  const { locale } = useI18n()
  const language = isLanguageCode(locale) ? locale : DEFAULT_LANGUAGE
  const known = places.some((p) => p.en === value)
  return (
    <Select {...props} value={value} onChange={(e) => onChange(e.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {value && !known && <option value={value}>{value}</option>}
      {places.map((place) => (
        <option key={place.en} value={place.en}>
          {placeLabel(place, language)}
        </option>
      ))}
    </Select>
  )
}

/** Step 4: from big to small — state and district from lists, then taluka, village, pincode and the street. */
export function AddressStep({ links, initial }: { links: StepLinks; initial: AddressValues }) {
  const { t } = useI18n()
  const [values, setValues] = useState<AddressValues>({ ...initial, state: initial.state || DEFAULT_STATE })
  const set = (key: keyof AddressValues) => (value: string) => setValues((v) => ({ ...v, [key]: value }))
  const districts = DISTRICTS_BY_STATE[values.state]
  const step = useStepSave()
  const errors = step.fieldErrors

  const submit = () => {
    if (!step.check(locationStepSchema, values)) return
    step.save(() => saveAddressStep(values), links.nextHref)
  }

  return (
    <StepShell links={links} title={t('profile.address.title')} help={t('profile.address.help')} onSubmit={submit} pending={step.pending} error={step.error}>
      <FormField label={t('field.state')} error={errors.state} required>
        <PlaceSelect
          places={INDIAN_STATES}
          value={values.state}
          onChange={(state) => setValues((v) => ({ ...v, state, district: state === v.state ? v.district : '' }))}
        />
      </FormField>
      <FormField label={t('field.district')} error={errors.district} required>
        {districts ? (
          <PlaceSelect places={districts} value={values.district} onChange={set('district')} placeholder={t('profile.address.pickDistrict')} />
        ) : (
          <Input value={values.district} onChange={(e) => set('district')(e.target.value)} autoComplete="address-level2" maxLength={100} />
        )}
      </FormField>
      <VoiceField label={t('field.taluka')} value={values.taluka} onChange={set('taluka')} error={errors.taluka} optional>
        <Input value={values.taluka} onChange={(e) => set('taluka')(e.target.value)} maxLength={100} />
      </VoiceField>
      <VoiceField label={t('field.village')} value={values.village} onChange={set('village')} error={errors.village} required>
        <Input value={values.village} onChange={(e) => set('village')(e.target.value)} autoComplete="address-level3" maxLength={100} />
      </VoiceField>
      <FormField label={t('field.pincode')} error={errors.pincode} optional>
        <Input value={values.pincode} onChange={(e) => set('pincode')(e.target.value)} inputMode="numeric" autoComplete="postal-code" maxLength={6} />
      </FormField>
      <VoiceField label={t('field.addressLine')} value={values.address_line} onChange={set('address_line')} error={errors.address_line} optional>
        <Input
          value={values.address_line}
          onChange={(e) => set('address_line')(e.target.value)}
          placeholder={t('field.addressPlaceholder')}
          autoComplete="street-address"
          maxLength={200}
        />
      </VoiceField>
    </StepShell>
  )
}
