import { ArrowLeft, CalendarClock, CheckCircle2, Clapperboard, GalleryHorizontal, ImageIcon, Pencil, Sparkles } from 'lucide-react'
import { AICopyView } from '@/components/ai/ai-copy-view'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ContentStatusBadge, ContentTypeBadge } from '@/components/content/content-badges'
import { ContentPreview } from '@/components/content/content-preview'
import { DeleteContentButton } from '@/components/content/delete-content-button'
import { JobCard } from '@/components/publishing/job-card'
import { PublishSheet } from '@/components/publishing/publish-sheet'
import { StatusShareButton } from '@/components/publishing/status-share-button'
import { StatusActions } from '@/components/content/status-actions'
import { GoPublishButton } from '@/components/content/go-publish-button'
import { MakeSteps } from '@/components/media/make-steps'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { PUBLISHABLE_STATUSES, type ContentStatus } from '@/lib/config/content'
import { isEditable } from '@/lib/content/status'
import { getContentItem } from '@/lib/data/content'
import { getCarouselView, getReelVideo, listMediaForContent } from '@/lib/data/media'
import { getNextFreeSlot } from '@/lib/data/posting-slots'
import { getPublishOptions } from '@/lib/data/publish-options'
import { listJobsForContent } from '@/lib/data/publishing'
import { storyboardSchema } from '@/lib/validation/media'
import { getMessages, getTranslator } from '@/lib/i18n'
import { templateName } from '@/lib/content/template-text'
import { cn } from '@/lib/utils/cn'
import { formatDateTime, intlLocale } from '@/lib/utils/datetime'
import type { ContentType } from '@/lib/config/content'
import type { MessageKey } from '@/lib/i18n'
import { generatedCopySchema, hasGeneratedCopy } from '@/services/ai/output'
import { isAIConfigured } from '@/services/ai/provider'
import { WriteWithAIButton } from '@/components/ai/write-with-ai-button'
import { proOnly } from '@/components/modes/pro-gate'

export const metadata: Metadata = { title: 'Content' }

export default async function ContentDetailPage({ params, searchParams }: PageProps<'/dashboard/content/[id]'>) {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const [{ id }, query] = await Promise.all([params, searchParams])
  const justCreated = query.created === '1'
  const [{ business, profile }, item] = await Promise.all([requireOnboardedBusiness(), getContentItem(id)])
  // Not found and "belongs to someone else" look the same: no information leaks.
  if (!item) notFound()
  const canPublish = PUBLISHABLE_STATUSES.includes(item.status as ContentStatus)
  const [media, jobs, carousel, reelVideo, publish, nextSlot] = await Promise.all([
    listMediaForContent(item.id),
    listJobsForContent(item.id, 5),
    item.content_type === 'CAROUSEL' ? getCarouselView(item.carousel) : null,
    item.content_type === 'REEL' ? getReelVideo(item.id) : null,
    canPublish ? getPublishOptions(item, { name: business.business_name, phone: business.phone }) : null,
    canPublish ? getNextFreeSlot() : null,
  ])
  const storyboard = item.storyboard ? storyboardSchema.safeParse(item.storyboard) : null

  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const status = item.status as ContentStatus
  const parsedCopy = generatedCopySchema.safeParse(item.generated_copy ?? undefined)
  const copy = item.generated_copy && parsedCopy.success && hasGeneratedCopy(parsedCopy.data) ? parsedCopy.data : null
  const providerName = item.ai_provider === 'gemini' ? 'Google Gemini' : item.ai_provider
  // WhatsApp Status: a reel goes as its video, other posts with their newest picture (same as the publish sheet).
  const statusMedia = publish ? (publish.media.find((m) => m.kind === 'video') ?? publish.media[0] ?? null) : null

  // Reel and carousel (competitor features stage 34, owner's request 2026-12-16: "ekdam sopa"): while the post can be
  // changed, one "next step" card right under the title says where the owner is (सीन → व्हिडिओ → लोकांना दाखवा) and
  // holds the one button for it; "लोकांना दाखवा" is in it only once the reel video / the carousel is made.
  const flow = isEditable(status) && (item.content_type === 'REEL' || item.content_type === 'CAROUSEL')
  const isReel = item.content_type === 'REEL'
  const editorHref = `/dashboard/content/${item.id}/${isReel ? 'storyboard' : 'carousel'}`
  const flowSteps = isReel ? [t('make.reel.scenes'), t('make.reel.video'), t('make.show')] : [t('make.carousel.slides'), t('make.show')]
  const flowStep = isReel ? (!storyboard?.success ? 0 : !reelVideo ? 1 : 2) : carousel ? 1 : 0
  const flowReady = flowStep === flowSteps.length - 1
  const flowLabel = isReel ? (flowStep === 0 ? t('reel.create') : t('reelVideo.make')) : t('carousel.create')

  return (
    <>
      <Link
        href="/dashboard/content"
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t('content.backToList')}
      </Link>

      {justCreated && copy && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success">
          <CheckCircle2 aria-hidden className="size-5 shrink-0" />
          {t('composer.created')}
        </p>
      )}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <ContentTypeBadge type={item.content_type} t={t} />
            <ContentStatusBadge status={status} t={t} />
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight break-words sm:text-3xl">{item.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {publish && !flow && (
            <PublishSheet
              contentId={item.id}
              title={item.title}
              status={item.status}
              accounts={publish.accounts}
              media={publish.media}
              captions={publish.sheetCaptions}
              publishedAccountIds={publish.publishedAccountIds}
              credits={publish.credits}
              maxAccounts={publish.maxAccounts}
              nextSlot={nextSlot}
              triggerLabel={t('publishing.publishButton')}
              triggerClassName="min-h-11"
            />
          )}
          {isEditable(status) && (
            <Link href={`/dashboard/content/${item.id}/edit`} className={buttonVariants({ variant: PUBLISHABLE_STATUSES.includes(status) ? 'secondary' : 'primary' })}>
              <Pencil aria-hidden className="size-4" />
              {t('content.edit')}
            </Link>
          )}
          <DeleteContentButton id={item.id} title={item.title} redirectTo="/dashboard/content" />
        </div>
      </div>

      {flow && (
        <Card className="mb-6 flex flex-col gap-4 sm:max-w-md" data-testid="next-step">
          <CardTitle className="text-base">{t('make.next')}</CardTitle>
          <MakeSteps label={t('make.steps')} doneLabel={t('make.done')} steps={flowSteps} current={flowStep} />
          {flowReady ? (
            publish ? (
              <PublishSheet
                contentId={item.id}
                title={item.title}
                status={item.status}
                accounts={publish.accounts}
                media={publish.media}
                captions={publish.sheetCaptions}
                publishedAccountIds={publish.publishedAccountIds}
                credits={publish.credits}
                maxAccounts={publish.maxAccounts}
                nextSlot={nextSlot}
                triggerLabel={t('publishing.publishButton')}
                triggerClassName="min-h-14 w-full rounded-2xl text-lg font-semibold"
              />
            ) : (
              <GoPublishButton contentId={item.id} status={item.status} label={t('publishing.publishButton')} />
            )
          ) : (
            <Link href={editorHref} className={cn(buttonVariants({ variant: 'accent', size: 'xl', fullWidth: true }), 'rounded-2xl')}>
              {isReel ? <Clapperboard aria-hidden className="size-5" /> : <GalleryHorizontal aria-hidden className="size-5" />}
              {flowLabel}
            </Link>
          )}
          {flowReady && (
            <Link href={editorHref} className={cn(buttonVariants({ variant: 'secondary', fullWidth: true }), 'rounded-2xl')}>
              {isReel ? <Clapperboard aria-hidden className="size-4" /> : <GalleryHorizontal aria-hidden className="size-4" />}
              {isReel ? t('reel.open') : t('carousel.open')}
            </Link>
          )}
        </Card>
      )}

      {publish && statusMedia && (
        <div className="mb-6 sm:max-w-sm">
          <StatusShareButton media={statusMedia} title={item.title} text={publish.sheetCaptions.WHATSAPP} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
        <Card>
          <CardTitle className="mb-4 flex items-center gap-2 text-base">
            <Sparkles aria-hidden className="size-4 text-primary" />
            {t('ai.resultTitle')}
          </CardTitle>
          {copy ? (
            <AICopyView
              type={item.content_type as ContentType}
              copy={copy}
              t={t}
              generatedLabel={
                item.ai_generated_at && providerName
                  ? t('ai.generatedWith', { provider: providerName, date: formatDateTime(item.ai_generated_at, locale) })
                  : undefined
              }
            />
          ) : (
            <div className="flex flex-col gap-3 text-sm">
              <p className="font-medium">{t('ai.noContentYet')}</p>
              {isEditable(status) && isAIConfigured() ? (
                <WriteWithAIButton contentId={item.id} />
              ) : (
                isEditable(status) && <p className="text-muted-foreground">{t('ai.noContentHint')}</p>
              )}
            </div>
          )}
        </Card>
        <Card>
          <ContentPreview
            values={item}
            templateName={item.template ? templateName(getMessages(profile?.preferred_language), item.template) : undefined}
            t={t}
            extraRows={[
              [t('contentField.tone'), item.tone ? t(`tone.${item.tone}` as MessageKey) : t('contentField.toneDefault')],
              [t('content.business'), business.business_name],
              [t('content.created'), formatDateTime(item.created_at, locale)],
              [t('content.updated'), formatDateTime(item.updated_at, locale)],
            ]}
          />
        </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardTitle className="text-base">{t('content.changeStatus')}</CardTitle>
            {item.scheduled_for && (
              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-primary">
                <CalendarClock aria-hidden className="size-4" />
                {t('content.scheduledFor')}: {formatDateTime(item.scheduled_for, locale)}
              </p>
            )}
            <div className="mt-3">
              <StatusActions id={item.id} status={status} scheduledFor={item.scheduled_for} />
            </div>
          </Card>
          <Card>
            <CardTitle className="text-base">{t('media.forContent')}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">{t('media.forContentHint')}</p>
            <div className="mt-3 flex flex-col gap-2">
              {item.content_type === 'CAROUSEL' && !flow && (
                <Link href={`/dashboard/content/${item.id}/carousel`} className={buttonVariants({ variant: carousel ? 'secondary' : 'primary', fullWidth: true })}>
                  <GalleryHorizontal aria-hidden className="size-4" />
                  {carousel ? t('carousel.open') : t('carousel.create')}
                </Link>
              )}
              <Link href={`/dashboard/content/${item.id}/poster`} className={buttonVariants({ variant: 'secondary', fullWidth: true })}>
                <ImageIcon aria-hidden className="size-4" />
                {t('media.createPoster')}
              </Link>
              {item.content_type === 'REEL' && !flow && (
                <Link href={`/dashboard/content/${item.id}/storyboard`} className={buttonVariants({ variant: 'secondary', fullWidth: true })}>
                  <Clapperboard aria-hidden className="size-4" />
                  {storyboard?.success ? t('reel.open') : t('reel.create')}
                </Link>
              )}
            </div>
            {item.content_type === 'REEL' && storyboard?.success && (
              <p className="mt-2 text-sm text-muted-foreground">
                {t('reel.summary', { scenes: storyboard.data.scenes.length, seconds: storyboard.data.total_duration })}
              </p>
            )}
            {carousel && (
              <div id="carousel" className="mt-3 scroll-mt-20">
                <p className="text-sm text-muted-foreground">{t('carousel.summary', { n: carousel.slides.length, ratio: carousel.aspectRatio })}</p>
                <ol className="mt-2 flex snap-x gap-2 overflow-x-auto pb-2" aria-label={t('carousel.slides')}>
                  {carousel.slides.map((slide, i) => (
                    <li key={slide.id} className="w-28 shrink-0 snap-start">
                      <Link
                        href={`/dashboard/media/${slide.id}`}
                        aria-label={t('carousel.slideN', { n: i + 1 })}
                        className={cn('block overflow-hidden rounded-lg border bg-muted', carousel.aspectRatio === '4:5' ? 'aspect-[4/5]' : 'aspect-square')}
                      >
                        {slide.url && (
                          // eslint-disable-next-line @next/next/no-img-element -- private signed URL, not optimisable
                          <img src={slide.url} alt="" loading="lazy" className="size-full object-cover" />
                        )}
                      </Link>
                      <span className="mt-0.5 block text-center text-xs font-medium">{i + 1}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {media.length > 0 && (
              <ul className="mt-3 grid grid-cols-3 gap-2" aria-label={t('media.forContent')}>
                {media.map((asset) => (
                  <li key={asset.id}>
                    <Link href={`/dashboard/media/${asset.id}`} className="block aspect-square overflow-hidden rounded-lg border bg-muted">
                      {asset.url && asset.asset_type === 'VIDEO' ? (
                        <video src={`${asset.url}#t=0.5`} muted playsInline preload="metadata" aria-label={t('media.type.VIDEO')} className="size-full object-cover" />
                      ) : (
                        asset.url && (
                          // eslint-disable-next-line @next/next/no-img-element -- private signed URL, not optimisable
                          <img src={asset.url} alt={t(asset.asset_type === 'POSTER' ? 'media.type.POSTER' : 'media.type.IMAGE')} loading="lazy" className="size-full object-cover" />
                        )
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {status === 'SCHEDULED' && <p className="text-sm text-muted-foreground">{t('publishing.notice')}</p>}
          <section aria-labelledby="publishing-history" className="flex flex-col gap-3">
            <h2 id="publishing-history" className="text-base font-semibold">
              {t('publishing.history')}
            </h2>
            {jobs.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('publishing.historyEmpty')}</p>
            ) : (
              jobs.map((job) => <JobCard key={job.id} job={job} t={t} locale={locale} showContent={false} />)
            )}
          </section>
        </div>
      </div>
    </>
  )
}
