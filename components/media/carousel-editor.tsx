'use client'

import { ArrowLeft, ArrowRight, ChevronDown, ImagePlus, Palette, Plus, Save, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { discardCarouselSlides, saveCarousel, saveCarouselSlide } from '@/app/dashboard/content/[id]/carousel/actions'
import { ActionError } from '@/components/billing/action-error'
import { LIMIT_MESSAGES } from '@/lib/config/billing'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { FoldCard } from '@/components/ui/fold-card'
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
import { MakeSteps } from './make-steps'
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

/** A swipe must move the picture this far (px, or a fifth of its width if smaller) to change slides. */
const SWIPE_MIN = 60

/**
 * Carousel editor: slides (add, remove, reorder, text and picture per slide), one design and size for all, and a
 * live preview the owner swipes like Instagram (owner's request, 2026-12-05: no arrow buttons; add buttons right
 * under Save; the strip of all slides folded away). Saving renders every slide in the browser with the poster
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
  const [showAll, setShowAll] = useState(false)
  // Swipe on the preview: the picture follows the finger (or mouse), then snaps to the next/previous slide.
  const swipe = useRef<{ id: number; x: number; y: number; dx: number; horizontal: boolean | null } | null>(null)
  const slideRef = useRef<HTMLDivElement>(null)
  const [dragX, setDragX] = useState(0)
  const [settling, setSettling] = useState(false)
  const [enter, setEnter] = useState<{ from: 'left' | 'right'; at: number } | null>(null)

  const urls = useMemo(() => new Map(pictures.map((p) => [p.id, p.url])), [pictures])
  const current = slides[Math.min(active, slides.length - 1)]
  const index = slides.indexOf(current)
  const shared = { businessName: current.texts.businessName, footer: current.texts.footer }
  const full = slides.length >= CAROUSEL_SLIDES.max
  const locked = busy !== null
  const onImageError = useCallback(() => setError('media.error.pictureLoad'), [])

  function goTo(to: number) {
    if (to < 0 || to >= slides.length || to === index) return
    setEnter({ from: to > index ? 'right' : 'left', at: to })
    setActive(to)
  }

  // The new slide slides in from the side it came from (skipped when the phone asks for less motion).
  useEffect(() => {
    const node = slideRef.current
    if (!enter || !node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const offset = enter.from === 'right' ? '30%' : '-30%'
    node.animate([{ transform: `translateX(${offset})`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' })
  }, [enter])

  function onSwipeStart(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, horizontal: null }
    setSettling(false)
  }

  function onSwipeMove(e: ReactPointerEvent<HTMLDivElement>) {
    const s = swipe.current
    if (!s || s.id !== e.pointerId) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    // Decide once whether this is a sideways swipe or the page scrolling up/down.
    if (s.horizontal === null && Math.hypot(dx, dy) > 8) {
      s.horizontal = Math.abs(dx) > Math.abs(dy)
      if (s.horizontal) e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    if (!s.horizontal) return
    s.dx = dx
    const atEdge = (dx > 0 && index === 0) || (dx < 0 && index === slides.length - 1)
    setDragX(atEdge ? dx / 4 : dx)
  }

  function onSwipeEnd(e: ReactPointerEvent<HTMLDivElement>, commit: boolean) {
    const s = swipe.current
    if (!s || s.id !== e.pointerId) return
    swipe.current = null
    const to = index + (s.dx < 0 ? 1 : -1)
    if (commit && s.horizontal && Math.abs(s.dx) > Math.min(SWIPE_MIN, e.currentTarget.clientWidth / 5) && to >= 0 && to < slides.length) {
      setDragX(0)
      goTo(to)
      return
    }
    setSettling(true)
    setDragX(0)
  }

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
    setEnter({ from: 'right', at: index + 1 })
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
    <>
    {/* स्लाइड्स → लोकांना दाखवा: after saving, the post's page has the one "लोकांना दाखवा" button (stage 34). */}
    <MakeSteps label={t('make.steps')} doneLabel={t('make.done')} steps={[t('make.carousel.slides'), t('make.show')]} current={0} className="mb-4" />
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="lg:order-2">
        <div className="flex flex-col gap-3 lg:sticky lg:top-4">
          <Card className="p-3">
            <div className="mb-2 flex items-center justify-between gap-2 text-sm">
              <span className="font-semibold">{t('carousel.slideOf', { n: index + 1, total: slides.length })}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{aspectRatio}</span>
            </div>
            <div className={cn('mx-auto overflow-hidden rounded-xl', aspectRatio === '4:5' ? 'max-w-[20rem]' : 'max-w-[22rem]')}>
              <div
                role="group"
                aria-roledescription={t('carousel.roleDescription')}
                aria-label={t('carousel.slideOf', { n: index + 1, total: slides.length })}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') goTo(index + 1)
                  else if (e.key === 'ArrowLeft') goTo(index - 1)
                  else return
                  e.preventDefault()
                }}
                onPointerDown={onSwipeStart}
                onPointerMove={onSwipeMove}
                onPointerUp={(e) => onSwipeEnd(e, true)}
                onPointerCancel={(e) => onSwipeEnd(e, false)}
                onTransitionEnd={() => setSettling(false)}
                style={{ transform: dragX ? `translateX(${dragX}px)` : undefined, touchAction: 'pan-y' }}
                className={cn(
                  'cursor-grab rounded-xl select-none focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing',
                  settling && 'transition-transform duration-200 ease-out',
                )}
              >
                <div ref={slideRef}>
                  <PosterCanvas
                    template={template}
                    aspectRatio={aspectRatio}
                    texts={current.texts}
                    imageUrl={imageUrlOf(current)}
                    label={t('carousel.previewLabel', { n: index + 1 })}
                    onImageError={onImageError}
                    className="pointer-events-none"
                  />
                </div>
              </div>
            </div>
            <div role="group" aria-label={t('carousel.slides')} className="mt-2 flex flex-wrap justify-center">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={t('carousel.goTo', { n: i + 1 })}
                  aria-current={i === index ? 'true' : undefined}
                  // 32 × 44 px: tall enough for a thumb, narrow enough that 10 slides fit on one row of a phone.
                  className="flex h-11 w-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className={cn('size-2 rounded-full', i === index ? 'bg-primary' : isEmpty(slide) ? 'bg-destructive' : 'bg-border')} />
                </button>
              ))}
            </div>
            <p className="text-center text-xs text-muted-foreground">{t('carousel.swipeHint')}</p>
          </Card>

          <div className="flex flex-col gap-2">
            <ActionError messageKey={error} />
            <Button type="button" variant="accent" size="xl" fullWidth className="rounded-2xl" onClick={onSave} loading={busy === 'save'} disabled={locked}>
              <Save aria-hidden className="size-5" />
              {busy === 'save' && progress ? t('carousel.saving', { n: progress.done, total: progress.total }) : t('carousel.save')}
            </Button>
            <p className="text-center text-xs text-muted-foreground">{t('carousel.saveHint')}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={addSlide} disabled={locked || full}>
                <Plus aria-hidden className="size-4" />
                {t('carousel.addSlide')}
              </Button>
              <input
                ref={photosRef}
                type="file"
                // The visible button opens it; not a second tab stop.
                tabIndex={-1}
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
            {full && <p className="text-center text-xs text-muted-foreground">{t('carousel.fullHint', { max: CAROUSEL_SLIDES.max })}</p>}

            {/* All slides at a glance: folded away by default (the preview above already shows each slide). */}
            <div className="rounded-xl border bg-card">
              <button
                type="button"
                onClick={() => setShowAll((open) => !open)}
                aria-expanded={showAll}
                className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t('carousel.allSlides', { n: slides.length })}
                <ChevronDown aria-hidden className={cn('size-4 transition-transform', showAll && 'rotate-180')} />
              </button>
              {showAll && (
                <div className="px-3 pb-3">
                  <p className="mb-2 text-xs text-muted-foreground">{t('carousel.slidesHint', { min: CAROUSEL_SLIDES.min, max: CAROUSEL_SLIDES.max })}</p>
                  <ol className="flex snap-x gap-2 overflow-x-auto pb-2" aria-label={t('carousel.slides')}>
                    {slides.map((slide, i) => (
                      <li key={slide.id} className="w-20 shrink-0 snap-start">
                        <button
                          type="button"
                          onClick={() => goTo(i)}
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
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4 lg:order-1">
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">{t('carousel.slideN', { n: index + 1 })}</CardTitle>
            <div className="flex items-center gap-1">
              {/* The arrows change the slide's place (not which slide is shown): said in words (stage 34). */}
              <span aria-hidden className="text-xs text-muted-foreground">{t('carousel.order')}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => move(-1)} disabled={locked || index === 0} aria-label={t('carousel.moveLeft')}>
                <ArrowLeft aria-hidden className="size-4" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => move(1)} disabled={locked || index === slides.length - 1} aria-label={t('carousel.moveRight')}>
                <ArrowRight aria-hidden className="size-4" />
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
            {/* Badge and button text are folded; a slide that has them opens with them shown. */}
            <details key={current.id} open={Boolean(current.texts.badge.trim() || current.texts.cta.trim())} className="group/more rounded-2xl border border-border">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {t('carousel.moreText')}
                <ChevronDown aria-hidden className="size-4 transition group-open/more:rotate-180" />
              </summary>
              <div className="flex flex-col gap-3 border-t border-border p-3">
                <FormField label={t('poster.field.badge')} optional hint={t('poster.field.badgeHint')}>
                  <Input value={current.texts.badge} onChange={(e) => setText('badge', e.target.value)} disabled={locked} />
                </FormField>
                <FormField label={t('poster.field.cta')} optional>
                  <Input value={current.texts.cta} onChange={(e) => setText('cta', e.target.value)} disabled={locked} />
                </FormField>
              </div>
            </details>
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

        <FoldCard
          testId="carousel-design"
          icon={<Palette aria-hidden className="size-5" />}
          title={t('carousel.designFold')}
          status={`${templates.find((option) => option.slug === template)?.name ?? ''} · ${aspectRatio}`}
        >
          <div className="flex flex-col gap-5">
          <section>
          <h3 className="mb-3 text-base font-semibold">{t('poster.chooseTemplate')}</h3>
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
          </section>

          <section>
          <h3 className="mb-3 text-base font-semibold">{t('poster.chooseSize')}</h3>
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
          </section>

          <section>
          <h3 className="text-base font-semibold">{t('carousel.shopDetails')}</h3>
          <p className="mt-1 mb-3 text-sm text-muted-foreground">{t('carousel.shopDetailsHint')}</p>
          <div className="flex flex-col gap-3">
            <FormField label={t('poster.field.businessName')}>
              <Input value={shared.businessName} onChange={(e) => setShared('businessName', e.target.value)} disabled={locked} />
            </FormField>
            <FormField label={t('poster.field.footer')} optional>
              <Input value={shared.footer} onChange={(e) => setShared('footer', e.target.value)} disabled={locked} />
            </FormField>
          </div>
          </section>
          </div>
        </FoldCard>
      </div>
    </div>
    </>
  )
}
