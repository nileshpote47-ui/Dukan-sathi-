'use client'

import { ChevronLeft, ChevronRight, ImagePlus, Plus, Save, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useMemo, useRef, useState } from 'react'
import { discardCarouselSlides, saveCarousel, saveCarouselSlide } from '@/app/dashboard/content/[id]/carousel/actions'
import { ActionError } from '@/components/billing/action-error'
import { LIMIT_MESSAGES } from '@/lib/config/billing'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { ASPECT_RATIO_LABELS, CAROUSEL_ASPECT_RATIOS, CAROUSEL_SLIDES, type CarouselAspectRatio } from '@/lib/config/media'
import { exportCanvas } from '@/lib/media/browser-image'
import { moveSlide, type CarouselDraft, type CarouselSlideDraft } from '@/lib/media/carousel'
import type { PosterTexts } from '@/lib/media/poster-layout'
import { uploadPhotos } from '@/lib/media/upload-photos'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'
import { PicturePicker, type Picture } from './picture-picker'
import { PosterCanvas, renderPoster } from './poster-canvas'
import type { PosterTemplateOption } from './poster-editor'
import type { StockOptions } from './stock-photo-search'

interface CarouselEditorProps {
  contentId: string
  templates: PosterTemplateOption[]
  initial: CarouselDraft
  pictures: Picture[]
  aiAvailable: boolean
  stock?: StockOptions
  /** Saved designs left this month (null = unlimited); 0 = saving would be refused. */
  exportsLeft: number | null
}

const SLIDE_LIMITS = { headline: 120, body: 400, badge: 60, cta: 80 } as const
const SHARED_LIMITS = { businessName: 100, footer: 120 } as const
type SlideField = keyof typeof SLIDE_LIMITS
type SharedField = keyof typeof SHARED_LIMITS

const newSlide = (shared: Pick<PosterTexts, SharedField>, imageId: string | null = null): CarouselSlideDraft => ({
  id: globalThis.crypto.randomUUID(),
  imageId,
  texts: { headline: '', body: '', badge: '', cta: '', ...shared },
})

const isEmpty = (slide: CarouselSlideDraft) => !slide.texts.headline.trim() && !slide.texts.body.trim() && !slide.imageId

/**
 * Carousel editor: slides (add, remove, reorder, text and picture per slide), one design and size for all, a live
 * preview of each slide and a strip of all slides. Saving renders every slide in the browser with the poster
 * drawing code, stores them one by one and then saves the carousel in order.
 */
export function CarouselEditor({ contentId, templates, initial, pictures: initialPictures, aiAvailable, stock, exportsLeft }: CarouselEditorProps) {
  const { t } = useI18n()
  const router = useRouter()
  const toast = useToast()
  const savingRef = useRef(false)
  const photosRef = useRef<HTMLInputElement>(null)
  const [template, setTemplate] = useState(initial.template)
  const [aspectRatio, setAspectRatio] = useState<CarouselAspectRatio>(initial.aspectRatio)
  const [slides, setSlides] = useState(initial.slides)
  const [active, setActive] = useState(0)
  const [pictures, setPictures] = useState(initialPictures)
  const [busy, setBusy] = useState<'save' | 'photos' | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)

  const urls = useMemo(() => new Map(pictures.map((p) => [p.id, p.url])), [pictures])
  const current = slides[Math.min(active, slides.length - 1)]
  const index = slides.indexOf(current)
  const shared = { businessName: current.texts.businessName, footer: current.texts.footer }
  const full = slides.length >= CAROUSEL_SLIDES.max
  const locked = busy !== null
  const onImageError = useCallback(() => setError('media.error.pictureLoad'), [])

  const updateSlide = (id: string, change: (slide: CarouselSlideDraft) => CarouselSlideDraft) =>
    setSlides((prev) => prev.map((slide) => (slide.id === id ? change(slide) : slide)))
  const setText = (field: SlideField, value: string) =>
    updateSlide(current.id, (slide) => ({ ...slide, texts: { ...slide.texts, [field]: value.slice(0, SLIDE_LIMITS[field]) } }))
  // Shop name and the footer line are the same on every slide.
  const setShared = (field: SharedField, value: string) =>
    setSlides((prev) => prev.map((slide) => ({ ...slide, texts: { ...slide.texts, [field]: value.slice(0, SHARED_LIMITS[field]) } })))

  function addSlide() {
    if (full) return
    setSlides((prev) => [...prev.slice(0, index + 1), newSlide(shared), ...prev.slice(index + 1)])
    setActive(index + 1)
  }

  function removeSlide() {
    if (slides.length <= CAROUSEL_SLIDES.min) return
    setSlides((prev) => prev.filter((slide) => slide.id !== current.id))
    setActive(Math.max(0, index - 1))
  }

  function move(step: -1 | 1) {
    setSlides((prev) => moveSlide(prev, index, step))
    setActive(Math.min(slides.length - 1, Math.max(0, index + step)))
  }

  async function addPhotos(files: FileList | null) {
    const chosen = Array.from(files ?? [])
    if (photosRef.current) photosRef.current.value = ''
    if (!chosen.length || savingRef.current) return
    const room = CAROUSEL_SLIDES.max - slides.length
    if (room <= 0) {
      setError('carousel.error.full')
      return
    }
    savingRef.current = true
    setBusy('photos')
    setError(null)
    try {
      const result = await uploadPhotos(chosen.slice(0, room), { contentId, onProgress: (done, total) => setProgress({ done, total }) })
      const added = result.uploaded.map((photo) => ({ id: photo.id, url: photo.url, ai: false }))
      if (added.length) {
        setPictures((prev) => [...added, ...prev])
        setSlides((prev) => [...prev.slice(0, index + 1), ...added.map((p) => newSlide(shared, p.id)), ...prev.slice(index + 1)])
        setActive(index + 1)
      }
      if (chosen.length > room) setError('carousel.error.full')
      else if (result.firstError) setError(result.firstError)
      if (added.length) toast.success(t('carousel.photosAdded', { n: added.length }))
    } finally {
      savingRef.current = false
      setBusy(null)
      setProgress(null)
    }
  }

  async function onSave() {
    if (savingRef.current) return
    const empty = slides.findIndex(isEmpty)
    if (empty >= 0) {
      setActive(empty)
      setError('carousel.error.emptySlide')
      return
    }
    if (exportsLeft === 0) {
      setError(LIMIT_MESSAGES.media_export)
      return
    }
    savingRef.current = true
    setBusy('save')
    setError(null)
    const stored: string[] = []
    let saved = false
    try {
      for (const [i, slide] of slides.entries()) {
        setProgress({ done: i + 1, total: slides.length })
        const imageUrl = slide.imageId ? (urls.get(slide.imageId) ?? null) : null
        const blob = await exportCanvas(await renderPoster(template, aspectRatio, slide.texts, imageUrl))
        const form = new FormData()
        form.set('file', blob, blob.type === 'image/png' ? `slide-${i + 1}.png` : `slide-${i + 1}.jpg`)
        form.set('spec', JSON.stringify({ content_id: contentId, template, aspect_ratio: aspectRatio, index: i, texts: slide.texts, image_asset_id: slide.imageId }))
        const result = await saveCarouselSlide(form)
        if (!result.ok || !result.data) {
          setActive(i)
          setError(result.ok ? 'errors.saveFailed' : result.error)
          return
        }
        stored.push(result.data.id)
      }
      const result = await saveCarousel({
        content_id: contentId,
        template,
        aspect_ratio: aspectRatio,
        slides: slides.map((slide, i) => ({ texts: slide.texts, image_asset_id: slide.imageId, render_id: stored[i] })),
      })
      if (!result.ok) {
        // The server already removed this save's slides.
        stored.length = 0
        setError(result.error)
        return
      }
      saved = true
      toast.success(t('carousel.saved'))
      router.push(`/dashboard/content/${contentId}#carousel`)
    } catch {
      // A picture could not be loaded safely, or a slide is too large to export.
      setError('media.error.export')
    } finally {
      if (!saved && stored.length) void discardCarouselSlides({ content_id: contentId, ids: stored })
      savingRef.current = false
      setBusy(null)
      setProgress(null)
    }
  }

  const imageUrlOf = (slide: CarouselSlideDraft) => (slide.imageId ? (urls.get(slide.imageId) ?? null) : null)

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="lg:order-2">
        <div className="flex flex-col gap-3 lg:sticky lg:top-4">
          <Card className="p-3">
            <div className="mb-2 flex items-center justify-between gap-2 text-sm">
              <span className="font-semibold">{t('carousel.slideOf', { n: index + 1, total: slides.length })}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{aspectRatio}</span>
            </div>
            <div className={cn('mx-auto', aspectRatio === '4:5' ? 'max-w-[20rem]' : 'max-w-[22rem]')}>
              <PosterCanvas
                template={template}
                aspectRatio={aspectRatio}
                texts={current.texts}
                imageUrl={imageUrlOf(current)}
                label={t('carousel.previewLabel', { n: index + 1 })}
                onImageError={onImageError}
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setActive(index - 1)} disabled={index === 0} aria-label={t('carousel.previous')}>
                <ChevronLeft aria-hidden className="size-5" />
              </Button>
              <div className="flex gap-1" aria-hidden>
                {slides.map((slide, i) => (
                  <span key={slide.id} className={cn('size-2 rounded-full', i === index ? 'bg-primary' : 'bg-border')} />
                ))}
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setActive(index + 1)} disabled={index === slides.length - 1} aria-label={t('carousel.next')}>
                <ChevronRight aria-hidden className="size-5" />
              </Button>
            </div>
          </Card>

          <div className="flex flex-col gap-2">
            <ActionError messageKey={error} />
            <Button type="button" size="lg" fullWidth onClick={onSave} loading={busy === 'save'} disabled={locked}>
              <Save aria-hidden className="size-4" />
              {busy === 'save' && progress ? t('carousel.saving', { n: progress.done, total: progress.total }) : t('carousel.save')}
            </Button>
            <p className="text-center text-xs text-muted-foreground">{t('carousel.saveHint')}</p>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4 lg:order-1">
        <Card>
          <CardTitle className="text-base">{t('carousel.slides')}</CardTitle>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">{t('carousel.slidesHint', { min: CAROUSEL_SLIDES.min, max: CAROUSEL_SLIDES.max })}</p>
          <ol className="flex snap-x gap-2 overflow-x-auto pb-2" aria-label={t('carousel.slides')}>
            {slides.map((slide, i) => (
              <li key={slide.id} className="w-24 shrink-0 snap-start">
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-current={i === index ? 'true' : undefined}
                  aria-label={t('carousel.slideN', { n: i + 1 })}
                  className={cn('block w-full rounded-lg border-2 p-0.5', i === index ? 'border-primary' : 'border-transparent', isEmpty(slide) && 'border-dashed border-destructive')}
                >
                  <PosterCanvas
                    template={template}
                    aspectRatio={aspectRatio}
                    texts={slide.texts}
                    imageUrl={imageUrlOf(slide)}
                    scale={0.12}
                    label={t('carousel.slideN', { n: i + 1 })}
                    className="rounded-md shadow-none"
                  />
                  <span className="mt-0.5 block text-center text-xs font-medium">{i + 1}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={addSlide} disabled={locked || full}>
              <Plus aria-hidden className="size-4" />
              {t('carousel.addSlide')}
            </Button>
            <input
              ref={photosRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              aria-label={t('carousel.addPhotos')}
              onChange={(e) => void addPhotos(e.target.files)}
              disabled={locked || full}
            />
            <Button type="button" variant="secondary" size="sm" onClick={() => photosRef.current?.click()} loading={busy === 'photos'} disabled={locked || full}>
              <ImagePlus aria-hidden className="size-4" />
              {busy === 'photos' && progress ? t('media.picture.uploadingCount', { n: progress.done, total: progress.total }) : t('carousel.addPhotos')}
            </Button>
          </div>
          {full && <p className="mt-2 text-xs text-muted-foreground">{t('carousel.fullHint', { max: CAROUSEL_SLIDES.max })}</p>}
        </Card>

        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">{t('carousel.slideN', { n: index + 1 })}</CardTitle>
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => move(-1)} disabled={locked || index === 0} aria-label={t('carousel.moveLeft')}>
                <ChevronLeft aria-hidden className="size-4" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => move(1)} disabled={locked || index === slides.length - 1} aria-label={t('carousel.moveRight')}>
                <ChevronRight aria-hidden className="size-4" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={removeSlide} disabled={locked || slides.length <= CAROUSEL_SLIDES.min}>
                <Trash2 aria-hidden className="size-4" />
                {t('carousel.removeSlide')}
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <FormField label={t('carousel.field.headline')}>
              <Input value={current.texts.headline} onChange={(e) => setText('headline', e.target.value)} disabled={locked} />
            </FormField>
            <FormField label={t('poster.field.body')} optional>
              <Textarea rows={3} value={current.texts.body} onChange={(e) => setText('body', e.target.value)} disabled={locked} />
            </FormField>
            <FormField label={t('poster.field.badge')} optional hint={t('poster.field.badgeHint')}>
              <Input value={current.texts.badge} onChange={(e) => setText('badge', e.target.value)} disabled={locked} />
            </FormField>
            <FormField label={t('poster.field.cta')} optional>
              <Input value={current.texts.cta} onChange={(e) => setText('cta', e.target.value)} disabled={locked} />
            </FormField>
          </div>
        </Card>

        <Card>
          <CardTitle className="text-base">{t('carousel.slidePicture', { n: index + 1 })}</CardTitle>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">{t('carousel.pictureHint')}</p>
          <PicturePicker
            key={current.id}
            contentId={contentId}
            pictures={pictures}
            selectedId={current.imageId}
            onSelect={(picture) => updateSlide(current.id, (slide) => ({ ...slide, imageId: picture?.id ?? null }))}
            onAdded={(picture) => setPictures((prev) => [picture, ...prev])}
            aiAvailable={aiAvailable}
            generate={{ purpose: 'poster', aspect_ratio: aspectRatio, template }}
            disabled={locked}
            stock={stock}
          />
        </Card>

        <Card>
          <CardTitle className="mb-3 text-base">{t('poster.chooseTemplate')}</CardTitle>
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
                  disabled={locked}
                  className={cn('flex min-h-11 flex-col gap-2 rounded-xl border bg-card p-2 text-left text-sm hover:bg-muted', selected && 'border-primary ring-2 ring-primary')}
                >
                  <span aria-hidden className="block">
                    <PosterCanvas
                      template={option.slug}
                      aspectRatio={aspectRatio}
                      texts={slides[0].texts}
                      imageUrl={imageUrlOf(slides[0])}
                      scale={0.2}
                      label={t('poster.templateSample')}
                      className="rounded-lg shadow-none"
                    />
                  </span>
                  <span className="font-medium">{option.name}</span>
                </button>
              )
            })}
          </div>
        </Card>

        <Card>
          <CardTitle className="mb-3 text-base">{t('poster.chooseSize')}</CardTitle>
          <div role="radiogroup" aria-label={t('poster.chooseSize')} className="grid grid-cols-2 gap-2">
            {CAROUSEL_ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio}
                type="button"
                role="radio"
                aria-checked={ratio === aspectRatio}
                onClick={() => setAspectRatio(ratio)}
                disabled={locked}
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
        </Card>

        <Card>
          <CardTitle className="text-base">{t('carousel.shopDetails')}</CardTitle>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">{t('carousel.shopDetailsHint')}</p>
          <div className="flex flex-col gap-3">
            <FormField label={t('poster.field.businessName')}>
              <Input value={shared.businessName} onChange={(e) => setShared('businessName', e.target.value)} disabled={locked} />
            </FormField>
            <FormField label={t('poster.field.footer')} optional>
              <Input value={shared.footer} onChange={(e) => setShared('footer', e.target.value)} disabled={locked} />
            </FormField>
          </div>
        </Card>
      </div>
    </div>
  )
}
