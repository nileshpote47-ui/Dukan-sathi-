'use client'

import { Package, Trash2, Wrench } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { PhotoPickerField } from '@/components/ui/photo-picker'
import { OFFERING_KINDS, OFFERING_PRICE_MAX, OFFERINGS_MAX, type OfferingKind } from '@/lib/config/offerings'
import { resizeForUpload } from '@/lib/media/browser-image'
import { useI18n } from '@/lib/i18n/provider'
import type { StepLinks } from '@/lib/profile/journey'
import { offeringSchema } from '@/lib/validation/profile'
import { addOfferingAction, removeOfferingAction, uploadProfilePictureAction } from '@/app/profile/actions'
import { StepShell } from './step-shell'
import { useStepSave } from './use-step-save'
import { VoiceField } from './voice-field'

export interface OfferingView {
  id: string
  name: string
  kind: OfferingKind
  priceText: string | null
  photoUrl: string | null
}

const KIND_ICONS = { PRODUCT: Package, SERVICE: Wrench } as const

/**
 * Step 8: the shop's main products or services, one at a time (name, what it is, the price in the owner's own words
 * and a photo if they want). Each one is saved when added; "पुढे" also adds one that is typed but not yet added.
 */
export function OfferingsStep({ links, offerings, defaultKind }: { links: StepLinks; offerings: OfferingView[]; defaultKind: OfferingKind }) {
  const { t } = useI18n()
  const router = useRouter()
  const step = useStepSave()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<OfferingKind>(defaultKind)
  const [price, setPrice] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoKey, setPhotoKey] = useState(0)
  const [adding, startAdd] = useTransition()
  const [removing, setRemoving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const full = offerings.length >= OFFERINGS_MAX
  const busy = adding || step.pending || removing !== null

  /** Saves the typed item; resolves true when it was added. */
  async function addTyped(): Promise<boolean> {
    setError(null)
    setFieldErrors({})
    const values = { name, kind, price_text: price, photo_asset_id: null as string | null }
    const parsed = offeringSchema.safeParse(values)
    if (!parsed.success) {
      const errors: Record<string, string> = {}
      for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message
      setFieldErrors(errors)
      return false
    }
    if (photo) {
      const blob = await resizeForUpload(photo).catch(() => null)
      if (!blob) {
        setError(t('media.error.pictureLoad'))
        return false
      }
      const form = new FormData()
      form.set('purpose', 'offering')
      form.set('file', blob, 'offering.jpg')
      const uploaded = await uploadProfilePictureAction(form)
      if (!uploaded.ok || !uploaded.data) {
        setError(t(uploaded.ok ? 'errors.saveFailed' : uploaded.error))
        return false
      }
      values.photo_asset_id = uploaded.data.id
    }
    const result = await addOfferingAction(values)
    if (!result.ok) {
      if (result.fieldErrors) setFieldErrors(result.fieldErrors)
      else setError(t(result.error))
      return false
    }
    setName('')
    setPrice('')
    setPhoto(null)
    setPhotoKey((k) => k + 1)
    router.refresh()
    return true
  }

  const add = () => startAdd(async () => void (await addTyped()))

  const next = () => {
    if (!name.trim()) {
      step.go(links.nextHref)
      return
    }
    startAdd(async () => {
      if (await addTyped()) step.go(links.nextHref)
    })
  }

  const remove = (id: string) => {
    setRemoving(id)
    setError(null)
    removeOfferingAction(id)
      .then((result) => {
        if (result.ok) router.refresh()
        else setError(t(result.error))
      })
      .finally(() => setRemoving(null))
  }

  return (
    <StepShell links={links} title={t('profile.offerings.title')} help={t('profile.offerings.help')} onSubmit={next} pending={busy} error={step.error ?? error}>
      {offerings.length > 0 && (
        <section aria-labelledby="offerings-list" className="flex flex-col gap-2">
          <h2 id="offerings-list" className="font-semibold">
            {t('profile.offerings.list', { count: offerings.length, max: OFFERINGS_MAX })}
          </h2>
          <ul className="flex flex-col gap-2">
            {offerings.map((item) => {
              const Icon = KIND_ICONS[item.kind]
              return (
                <li key={item.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-2 pr-1">
                  {item.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                    <img src={item.photoUrl} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Icon className="size-5" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{item.name}</span>
                    <span className="block text-sm text-muted-foreground">
                      {t(`profile.offerings.kind.${item.kind}`)}
                      {item.priceText ? ` · ${item.priceText}` : ''}
                    </span>
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => remove(item.id)}
                    loading={removing === item.id}
                    disabled={busy}
                    aria-label={t('profile.offerings.remove', { name: item.name })}
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </Button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {full ? (
        <p className="rounded-2xl bg-muted p-4 text-base">{t('profile.offerings.limit', { max: OFFERINGS_MAX })}</p>
      ) : (
        <section aria-labelledby="offerings-add" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
          <h2 id="offerings-add" className="font-display text-lg font-bold">
            {offerings.length ? t('profile.offerings.addAnother') : t('profile.offerings.addFirst')}
          </h2>
          <VoiceField label={t('profile.offerings.name')} value={name} onChange={setName} error={fieldErrors.name} required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('profile.offerings.namePlaceholder')} maxLength={80} />
          </VoiceField>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">{t('profile.offerings.kindLabel')}</legend>
            <div className="flex gap-2">
              {OFFERING_KINDS.map((k) => {
                const Icon = KIND_ICONS[k]
                return (
                  <Chip key={k} selected={kind === k} onClick={() => setKind(k)} className="min-h-12 px-5 text-base">
                    <Icon aria-hidden className="size-4" />
                    {t(`profile.offerings.kind.${k}`)}
                  </Chip>
                )
              })}
            </div>
          </fieldset>
          <FormField label={t('profile.offerings.price')} hint={t('profile.offerings.priceHint')} error={fieldErrors.price_text} optional>
            <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder={t('profile.offerings.pricePlaceholder')} maxLength={OFFERING_PRICE_MAX} />
          </FormField>
          <PhotoPickerField
            key={photoKey}
            label={t('profile.offerings.photo')}
            help={t('profile.photo.pickHelp')}
            changeLabel={t('common.change')}
            removeLabel={t('common.remove')}
            onPick={setPhoto}
            busy={adding}
          />
          <Button variant="secondary" size="lg" onClick={add} loading={adding} disabled={busy && !adding}>
            {t('profile.offerings.add')}
          </Button>
        </section>
      )}
    </StepShell>
  )
}
