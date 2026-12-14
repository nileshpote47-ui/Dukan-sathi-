'use client'

import { Check } from 'lucide-react'
import { useState } from 'react'
import { FormField } from '@/components/ui/form-field'
import { Checkbox, Input } from '@/components/ui/input'
import { BUSINESS_CATEGORIES, type BusinessCategory } from '@/lib/config/categories'
import { CATEGORY_ICONS } from '@/lib/config/category-icons'
import { LANGUAGES, type LanguageCode } from '@/lib/config/languages'
import { useI18n } from '@/lib/i18n/provider'
import { decodeMessage } from '@/lib/validation/messages'
import { stepHref, type StepLinks } from '@/lib/profile/journey'
import { cn } from '@/lib/utils/cn'
import { categoryStepSchema, nameStepSchema } from '@/lib/validation/business'
import { profileContactSchema, profileLanguageSchema } from '@/lib/validation/profile'
import { saveCategoryStep, saveContactStep, saveLanguageStep, saveNameStep } from '@/app/profile/actions'
import { StepShell } from './step-shell'
import { useStepSave } from './use-step-save'
import { VoiceField } from './voice-field'

/** Step 1. A new shop is created on the next step (the database needs the category too), so the name travels in the link. */
export function NameStep({ links, initial, hasBusiness }: { links: StepLinks; initial: string; hasBusiness: boolean }) {
  const { t } = useI18n()
  const [name, setName] = useState(initial)
  const step = useStepSave()
  const submit = () => {
    const values = { business_name: name }
    if (!step.check(nameStepSchema, values)) return
    if (!hasBusiness) step.go(`${stepHref('category')}?name=${encodeURIComponent(name.trim())}`)
    else step.save(() => saveNameStep(values), links.nextHref)
  }
  return (
    <StepShell links={links} title={t('profile.name.title')} help={t('profile.name.help')} onSubmit={submit} pending={step.pending} error={step.error}>
      <VoiceField label={t('field.businessName')} value={name} onChange={setName} error={step.fieldErrors.business_name} required>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('field.businessNamePlaceholder')} autoComplete="organization" maxLength={100} />
      </VoiceField>
    </StepShell>
  )
}

/** Step 2: big tiles with a picture and the name. */
export function CategoryStep({ links, initial, pendingName }: { links: StepLinks; initial: BusinessCategory | null; pendingName: string | null }) {
  const { t } = useI18n()
  const [category, setCategory] = useState<BusinessCategory | null>(initial)
  const step = useStepSave()
  const submit = () => {
    const values = pendingName ? { business_name: pendingName, business_category: category ?? '' } : { business_category: category ?? '' }
    if (!step.check(categoryStepSchema, values)) return
    step.save(() => saveCategoryStep(values), links.nextHref)
  }
  const error = step.fieldErrors.business_category ?? step.fieldErrors.business_name
  const decoded = error ? decodeMessage(error) : null
  return (
    <StepShell links={links} title={t('profile.category.title')} help={t('profile.category.help')} onSubmit={submit} pending={step.pending} error={step.error}>
      <fieldset>
        <legend className="sr-only">{t('field.category')}</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BUSINESS_CATEGORIES.map((id) => {
            const Icon = CATEGORY_ICONS[id]
            const selected = category === id
            return (
              <label
                key={id}
                className={cn(
                  'relative flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-card p-3 text-center transition',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                  selected ? 'border-primary bg-primary-soft' : 'border-border hover:border-primary/50',
                )}
              >
                <input type="radio" name="category" value={id} checked={selected} onChange={() => setCategory(id)} className="sr-only" />
                <span aria-hidden className={cn('flex size-12 items-center justify-center rounded-2xl', selected ? 'bg-primary text-primary-foreground' : 'bg-primary-soft text-primary')}>
                  <Icon className="size-6" />
                </span>
                <span className="text-base leading-snug font-semibold">{t(`category.${id}`)}</span>
                {selected && <Check aria-hidden className="absolute top-2 right-2 size-5 text-primary" />}
              </label>
            )
          })}
        </div>
      </fieldset>
      {decoded && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(decoded.key, decoded.values)}
        </p>
      )}
    </StepShell>
  )
}

/** Step 3: the phone customers call; WhatsApp is usually the same number. */
export function ContactStep({ links, phone: initialPhone, whatsapp: initialWhatsapp }: { links: StepLinks; phone: string; whatsapp: string }) {
  const { t } = useI18n()
  const [phone, setPhone] = useState(initialPhone)
  const [same, setSame] = useState(!initialWhatsapp || initialWhatsapp === initialPhone)
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp)
  const step = useStepSave()
  const submit = () => {
    const values = { phone, whatsapp_number: same ? phone : whatsapp }
    if (!step.check(profileContactSchema, values)) return
    step.save(() => saveContactStep(values), links.nextHref)
  }
  return (
    <StepShell links={links} title={t('profile.contact.title')} help={t('profile.contact.help')} onSubmit={submit} pending={step.pending} error={step.error}>
      <FormField label={t('field.phone')} error={step.fieldErrors.phone} required>
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" />
      </FormField>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-input bg-card px-4 has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
        <Checkbox checked={same} onChange={(e) => setSame(e.target.checked)} />
        <span className="font-medium">{t('profile.contact.sameWhatsapp')}</span>
      </label>
      {!same && (
        <FormField label={t('field.whatsapp')} error={step.fieldErrors.whatsapp_number} optional>
          <Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} type="tel" inputMode="tel" placeholder="98765 43210" />
        </FormField>
      )}
    </StepShell>
  )
}

/** Step 5: one language for the app and the shop's posts. */
export function LanguageStep({ links, initial }: { links: StepLinks; initial: LanguageCode }) {
  const { t } = useI18n()
  const [language, setLanguage] = useState<LanguageCode>(initial)
  const step = useStepSave()
  const submit = () => {
    const values = { language }
    if (!step.check(profileLanguageSchema, values)) return
    step.save(() => saveLanguageStep(values), links.nextHref)
  }
  return (
    <StepShell links={links} title={t('profile.language.title')} help={t('profile.language.help')} onSubmit={submit} pending={step.pending} error={step.error}>
      <fieldset>
        <legend className="sr-only">{t('field.language')}</legend>
        <div className="grid gap-3">
          {LANGUAGES.map((lang) => {
            const selected = language === lang.code
            return (
              <label
                key={lang.code}
                lang={lang.code}
                className={cn(
                  'flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border-2 bg-card px-4 py-3 transition',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                  selected ? 'border-primary bg-primary-soft' : 'border-border hover:border-primary/50',
                )}
              >
                <input type="radio" name="language" value={lang.code} checked={selected} onChange={() => setLanguage(lang.code)} className="sr-only" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl font-bold">{lang.nativeLabel}</span>
                  <span className="block text-sm text-muted-foreground">{lang.sample}</span>
                </span>
                <span
                  aria-hidden
                  className={cn('flex size-7 shrink-0 items-center justify-center rounded-full border-2', selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}
                >
                  {selected && <Check className="size-4" />}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>
    </StepShell>
  )
}
