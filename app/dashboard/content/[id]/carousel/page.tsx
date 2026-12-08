import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHeader } from '@/components/layout/page-header'
import { CarouselEditor } from '@/components/media/carousel-editor'
import type { PosterTemplateOption } from '@/components/media/poster-editor'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { BASIC_LAYOUT_SLUG, isPosterLayoutSlug } from '@/lib/config/poster-templates'
import { getBillingOverview } from '@/lib/data/billing'
import { getContentItem, getTemplates } from '@/lib/data/content'
import { getAssetUrls, listPictures } from '@/lib/data/media'
import { getMessages, getTranslator } from '@/lib/i18n'
import { localizeTemplates } from '@/lib/content/template-text'
import { carouselDefaults, carouselFromSaved } from '@/lib/media/carousel'
import { stockOptions } from '@/lib/media/stock-options'
import { generatedCopySchema, hasGeneratedCopy } from '@/services/ai/output'
import { isImageGenerationConfigured } from '@/services/media/provider'
import { proOnly } from '@/components/modes/pro-gate'

export const metadata: Metadata = { title: 'Carousel' }
// AI pictures for a slide can take a while (each generation has its own shorter timeout).
export const maxDuration = 60

export default async function CarouselPage({ params }: PageProps<'/dashboard/content/[id]/carousel'>) {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const { id } = await params
  const [{ business, profile }, item, templates, pictures, billing] = await Promise.all([
    requireOnboardedBusiness(),
    getContentItem(id),
    getTemplates(),
    listPictures(),
    getBillingOverview(),
  ])
  if (!item) notFound()
  const t = getTranslator(profile?.preferred_language)

  const back = (
    <Link
      href={`/dashboard/content/${item.id}`}
      className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {t('poster.backToContent')}
    </Link>
  )

  if (item.content_type !== 'CAROUSEL') {
    return (
      <>
        {back}
        <PageHeader title={t('carousel.title')} />
        <Card>
          <p className="mb-4">{t('carousel.wrongType')}</p>
          <Link href={`/dashboard/content/${item.id}/poster`} className={buttonVariants({})}>
            {t('media.createPoster')}
          </Link>
        </Card>
      </>
    )
  }

  const parsedCopy = generatedCopySchema.safeParse(item.generated_copy ?? undefined)
  const copy = parsedCopy.success && hasGeneratedCopy(parsedCopy.data) ? parsedCopy.data : null
  // Re-open the saved carousel, or start from the AI copy and the owner's details.
  const initial = carouselFromSaved(item.carousel) ?? carouselDefaults(item, copy, business)

  // Pictures used by the slides are always offered, even when they are older than the newest 30.
  const options = pictures.map((p) => ({ id: p.id, url: p.url, ai: p.source_type === 'AI_GENERATED' }))
  const missing = initial.slides.map((s) => s.imageId).filter((pid): pid is string => Boolean(pid) && !options.some((p) => p.id === pid))
  const extraUrls = await getAssetUrls(missing)
  const pictureOptions = [...options, ...missing.filter((pid) => extraUrls[pid]).map((pid) => ({ id: pid, url: extraUrls[pid], ai: false }))]

  const templateOptions: PosterTemplateOption[] = [
    { slug: BASIC_LAYOUT_SLUG, name: t('poster.basicTemplate'), description: '' },
    ...localizeTemplates(getMessages(profile?.preferred_language), templates.filter((tpl) => isPosterLayoutSlug(tpl.slug))).map((tpl) => ({ slug: tpl.slug, name: tpl.name, description: tpl.description })),
  ]
  const exports = billing.usage.find((row) => row.feature_key === 'media_export')

  return (
    <>
      {back}
      <PageHeader title={t('carousel.title')} description={t('carousel.description', { title: item.title })} />
      <CarouselEditor
        contentId={item.id}
        templates={templateOptions}
        initial={initial}
        pictures={pictureOptions}
        aiAvailable={isImageGenerationConfigured()}
        stock={stockOptions(business.business_category, t)}
        exportsLeft={exports ? exports.remaining : null}
      />
    </>
  )
}
