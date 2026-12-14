'use client'

import { Palette, Save, Wand2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useRef, useState } from 'react'
import { savePoster } from '@/app/dashboard/media/actions'
import { DirectPosterPanel } from './direct-poster-panel'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { FoldCard } from '@/components/ui/fold-card'
import { FoldSection } from '@/components/ui/fold-section'
import { FormField } from '@/components/ui/form-field'
import { Checkbox, Input, Textarea } from '@/components/ui/input'
import { ActionError } from '@/components/billing/action-error'
import { useToast } from '@/components/ui/toast'
import { ASPECT_RATIO_KEYS, ASPECT_RATIO_LABELS, type AspectRatio } from '@/lib/config/media'
import { exportCanvas } from '@/lib/media/browser-image'
import type { PosterTexts } from '@/lib/media/poster-layout'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'
import { PicturePicker, type Picture } from './picture-picker'
import type { StockOptions } from './stock-photo-search'
import { PosterCanvas, type PosterBrandOptions } from './poster-canvas'

export interface PosterTemplateOption {
  slug: string
  name: string
  description: string
}

interface PosterEditorProps {
  contentId: string
  templates: PosterTemplateOption[]
  initial: { template: string; aspectRatio: AspectRatio; texts: PosterTexts; imageId: string | null; brand?: boolean }
  /** The owner's Brand Kit (colours, logo link, whether they chose their own colours). */
  brandKit: PosterBrandOptions & { custom: boolean }
  pictures: Picture[]
  aiAvailable: boolean
  /** Direct posters (AI designs the whole poster with the owner's text). */
  direct: { available: boolean; remaining: number | null }
  stock?: StockOptions
}

const TEXT_LIMITS: Record<keyof PosterTexts, number> = { headline: 120, body: 400, badge: 60, cta: 80, businessName: 100, footer: 120 }

/**
 * Poster / social creative editor: template → size → texts → picture → live preview → save.
 * The preview canvas is the exported file; the server validates it before storing.
 */
export function PosterEditor({ contentId, templates, initial, brandKit, pictures: initialPictures, aiAvailable, direct, stock }: PosterEditorProps) {
  const { t } = useI18n()
  const router = useRouter()
  const toast = useToast()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const savingRef = useRef(false)
  const [template, setTemplate] = useState(initial.template)
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(initial.aspectRatio)
  const [texts, setTexts] = useState<PosterTexts>(initial.texts)
  const [pictures, setPictures] = useState(initialPictures)
  const [picture, setPicture] = useState<Picture | null>(initialPictures.find((p) => p.id === initial.imageId) ?? null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  // Brand Kit: on by default once the owner has set their own colours or logo.
  const [useBrand, setUseBrand] = useState(initial.brand ?? (brandKit.custom || Boolean(brandKit.logoUrl)))
  const brand = useBrand ? brandKit : null

  const onImageError = useCallback(() => setError('media.error.pictureLoad'), [])

  const setText = (key: keyof PosterTexts, value: string) => setTexts((prev) => ({ ...prev, [key]: value.slice(0, TEXT_LIMITS[key]) }))

  async function onSave() {
    if (savingRef.current || !canvasRef.current) return
    if (!texts.headline.trim()) {
      setError('poster.error.headline')
      return
    }
    savingRef.current = true
    setSaving(true)
    setError(null)
    try {
      const blob = await exportCanvas(canvasRef.current)
      const form = new FormData()
      form.set('file', blob, blob.type === 'image/png' ? 'poster.png' : 'poster.jpg')
      form.set(
        'spec',
        JSON.stringify({ content_id: contentId, template, aspect_ratio: aspectRatio, texts, image_asset_id: picture?.id ?? null, brand: useBrand }),
      )
      const result = await savePoster(form)
      if (!result.ok || !result.data) {
        setError(result.ok ? 'errors.saveFailed' : result.error)
        return
      }
      toast.success(t('media.posterSaved'))
      router.push(`/dashboard/media/${result.data.id}`)
    } catch {
      // Export can fail if a picture could not be loaded safely or the poster is too large.
      setError('media.error.export')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const templateName = templates.find((o) => o.slug === template)?.name ?? ''

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      {/* Preview and the one main button first on phones (owner's request 2026-12-14: "Poster screens सोपे"). */}
      <div className="lg:order-2">
        <div className="lg:sticky lg:top-4">
          <Card className="p-3">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold">{t('poster.preview')}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{aspectRatio}</span>
            </div>
            <div
              className={cn('mx-auto', aspectRatio === '9:16' ? 'max-w-[18rem]' : aspectRatio === '16:9' ? 'max-w-full' : 'max-w-[24rem]')}
            >
              <PosterCanvas
                ref={canvasRef}
                template={template}
                aspectRatio={aspectRatio}
                texts={texts}
                imageUrl={picture?.url ?? null}
                label={t('poster.previewLabel')}
                onImageError={onImageError}
                brand={brand}
              />
            </div>
          </Card>
          <div className="mt-3 flex flex-col gap-2">
            <ActionError messageKey={error} />
            <Button type="button" variant="accent" size="xl" fullWidth className="rounded-2xl" onClick={onSave} loading={saving}>
              <Save aria-hidden className="size-5" />
              {saving ? t('common.saving') : t('poster.save')}
            </Button>
            <p className="text-center text-xs text-muted-foreground">{t('poster.saveHint')}</p>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4 lg:order-1">
        <Card>
          <CardTitle className="text-base">{t('media.picture.title')}</CardTitle>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">{t('poster.pictureHint')}</p>
          <PicturePicker
            contentId={contentId}
            pictures={pictures}
            selectedId={picture?.id ?? null}
            onSelect={setPicture}
            onAdded={(p) => setPictures((prev) => [p, ...prev])}
            aiAvailable={aiAvailable}
            generate={{ purpose: 'poster', aspect_ratio: aspectRatio, template }}
            disabled={saving}
            stock={stock}
          />
        </Card>

        {/* The text comes filled in from the post; changing it is folded away (Phase 10, Stage F). */}
        <FoldSection id="poster-texts" title={t('poster.texts')} hint={t('poster.textsHint')}>
          <div className="flex flex-col gap-3">
            <FormField label={t('poster.field.headline')}>
              <Input value={texts.headline} onChange={(e) => setText('headline', e.target.value)} />
            </FormField>
            <FormField label={t('poster.field.body')} optional>
              <Textarea rows={3} value={texts.body} onChange={(e) => setText('body', e.target.value)} />
            </FormField>
            <FormField label={t('poster.field.badge')} optional hint={t('poster.field.badgeHint')}>
              <Input value={texts.badge} onChange={(e) => setText('badge', e.target.value)} />
            </FormField>
            <FormField label={t('poster.field.cta')} optional>
              <Input value={texts.cta} onChange={(e) => setText('cta', e.target.value)} />
            </FormField>
            <FormField label={t('poster.field.businessName')}>
              <Input value={texts.businessName} onChange={(e) => setText('businessName', e.target.value)} />
            </FormField>
            <FormField label={t('poster.field.footer')} optional>
              <Input value={texts.footer} onChange={(e) => setText('footer', e.target.value)} />
            </FormField>
          </div>
        </FoldSection>

        {/* Design, size and brand colours: one fold. The small design previews are drawn only once it is opened. */}
        <FoldCard
          testId="poster-design"
          lazy
          icon={<Palette aria-hidden className="size-5" />}
          title={t('poster.designFold')}
          status={`${templateName} · ${aspectRatio}`}
        >
          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-2">
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <Checkbox checked={useBrand} onChange={(e) => setUseBrand(e.target.checked)} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t('poster.useBrand')}</span>
                  <span className="block text-sm text-muted-foreground">{t(brandKit.logoUrl ? 'poster.useBrandHint' : 'poster.useBrandNoLogo')}</span>
                </span>
                <span aria-hidden className="flex shrink-0 items-center gap-1">
                  <span className="size-7 rounded-full border border-black/10" style={{ backgroundColor: brandKit.primary }} />
                  <span className="size-7 rounded-full border border-black/10" style={{ backgroundColor: brandKit.accent }} />
                  {brandKit.logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed link
                    <img src={brandKit.logoUrl} alt="" className="size-8 rounded-md border border-border bg-white object-contain p-0.5" />
                  )}
                </span>
              </label>
              <Link href="/dashboard/my-dukaan#brand-kit" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-primary underline-offset-4 hover:underline">
                <Palette aria-hidden className="size-4" />
                {t('poster.changeBrand')}
              </Link>
            </section>

            <section>
              <h3 className="mb-3 font-semibold">{t('poster.chooseTemplate')}</h3>
              <div role="radiogroup" aria-label={t('poster.chooseTemplate')} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {templates.map((option) => {
                  const selected = option.slug === template
                  return (
                    <button
                      key={option.slug}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setTemplate(option.slug)}
                      className={cn(
                        'flex min-h-11 flex-col gap-2 rounded-xl border bg-card p-2 text-left text-sm hover:bg-muted',
                        selected && 'border-primary ring-2 ring-primary',
                      )}
                    >
                      {/* A real, small rendering of this design with the owner's own text and picture. */}
                      <span aria-hidden className="block">
                        <PosterCanvas
                          template={option.slug}
                          aspectRatio={aspectRatio === '16:9' ? '16:9' : '1:1'}
                          texts={texts}
                          imageUrl={picture?.url ?? null}
                          scale={0.25}
                          label={t('poster.templateSample')}
                          className="rounded-lg shadow-none"
                          brand={brand}
                        />
                      </span>
                      <span className="font-medium">{option.name}</span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section>
              <h3 className="mb-3 font-semibold">{t('poster.chooseSize')}</h3>
              <div role="radiogroup" aria-label={t('poster.chooseSize')} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ASPECT_RATIO_KEYS.map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    role="radio"
                    aria-checked={ratio === aspectRatio}
                    onClick={() => setAspectRatio(ratio)}
                    className={cn(
                      'flex min-h-11 flex-col items-center justify-center rounded-xl border bg-card px-2 py-1 text-sm hover:bg-muted',
                      ratio === aspectRatio && 'border-primary ring-2 ring-primary',
                    )}
                  >
                    <span className="font-semibold">{ratio}</span>
                    <span className="text-xs text-muted-foreground">{t(ASPECT_RATIO_LABELS[ratio])}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </FoldCard>

        <FoldCard testId="poster-ai" icon={<Wand2 aria-hidden className="size-5" />} title={t('directPoster.title')} status={t('poster.fold.ai')}>
          <DirectPosterPanel
            bare
            contentId={contentId}
            template={template}
            aspectRatio={aspectRatio}
            texts={texts}
            available={direct.available}
            remaining={direct.remaining}
          />
        </FoldCard>
      </div>
    </div>
  )
}
