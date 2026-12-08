import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHeader } from '@/components/layout/page-header'
import { PosterEditor, type PosterTemplateOption } from '@/components/media/poster-editor'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { BASIC_LAYOUT_SLUG, isPosterLayoutSlug } from '@/lib/config/poster-templates'
import { getContentItem, getTemplates } from '@/lib/data/content'
import { getMediaAsset, listPictures } from '@/lib/data/media'
import { getMessages, getTranslator } from '@/lib/i18n'
import { localizeTemplates } from '@/lib/content/template-text'
import { stockOptions } from '@/lib/media/stock-options'
import { posterDefaults, posterFromMetadata } from '@/lib/media/poster-defaults'
import { generatedCopySchema, hasGeneratedCopy } from '@/services/ai/output'
import { isDirectPosterConfigured, isImageGenerationConfigured } from '@/services/media/provider'
import { getBillingOverview } from '@/lib/data/billing'
import { getBrandKit } from '@/lib/data/brand-kit'
import { proOnly } from '@/components/modes/pro-gate'

export const metadata: Metadata = { title: 'Create poster' }
// AI pictures and direct posters can take a while; each generation has its own shorter timeout
// (a direct poster: one image call of up to ~110 s plus fitting).
export const maxDuration = 150

export default async function PosterPage({ params, searchParams }: PageProps<'/dashboard/content/[id]/poster'>) {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const { id } = await params
  const { from } = await searchParams
  const [{ business, profile }, item, templates, pictures, billing, kit] = await Promise.all([
    requireOnboardedBusiness(),
    getContentItem(id),
    getTemplates(),
    listPictures(),
    getBillingOverview(),
    getBrandKit(),
  ])
  const directUsage = billing.usage.find((row) => row.feature_key === 'direct_poster')
  if (!item) notFound()
  const t = getTranslator(profile?.preferred_language)

  const parsedCopy = generatedCopySchema.safeParse(item.generated_copy ?? undefined)
  const copy = parsedCopy.success && hasGeneratedCopy(parsedCopy.data) ? parsedCopy.data : null
  const defaults = posterDefaults(item, copy, business)

  // "Make another version" of a saved poster of this content: start from its settings.
  const source = typeof from === 'string' ? await getMediaAsset(from) : null
  const previous = source && source.content_item_id === item.id ? posterFromMetadata(source.metadata) : null
  const pictureOptions = pictures.map((p) => ({ id: p.id, url: p.url, ai: p.source_type === 'AI_GENERATED' }))

  const options: PosterTemplateOption[] = [
    { slug: BASIC_LAYOUT_SLUG, name: t('poster.basicTemplate'), description: '' },
    ...localizeTemplates(getMessages(profile?.preferred_language), templates.filter((tpl) => isPosterLayoutSlug(tpl.slug))).map((tpl) => ({ slug: tpl.slug, name: tpl.name, description: tpl.description })),
  ]

  return (
    <>
      <Link
        href={`/dashboard/content/${item.id}`}
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t('poster.backToContent')}
      </Link>
      <PageHeader title={t('poster.title')} description={t('poster.description', { title: item.title })} />
      <PosterEditor
        contentId={item.id}
        templates={options}
        initial={previous ?? { ...defaults, imageId: null }}
        brandKit={{ primary: kit.primary, accent: kit.accent, logoUrl: kit.logoUrl, custom: kit.custom }}
        pictures={pictureOptions}
        aiAvailable={isImageGenerationConfigured()}
        direct={{ available: isDirectPosterConfigured(), remaining: directUsage ? directUsage.remaining : null }}
        stock={stockOptions(business.business_category, t)}
      />
    </>
  )
}
