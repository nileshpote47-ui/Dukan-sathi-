import 'server-only'
import { usableAccountIds } from '@/lib/billing/channels'
import { ASPECT_RATIOS } from '@/lib/config/media'
import { CHANNELS, isChannel, type Channel } from '@/lib/config/publishing'
import { getBillingOverview } from '@/lib/data/billing'
import type { ContentItem } from '@/lib/data/content'
import { getCarouselView, listMediaForContent } from '@/lib/data/media'
import { listJobsForContent, listSocialAccounts } from '@/lib/data/publishing'
import { adaptCaption, defaultCaption, SHEET_CHANNELS, type SheetChannel } from '@/lib/publishing/compose'
import { needsReview } from '@/lib/services/publishing'
import { generatedCopySchema, hasGeneratedCopy } from '@/services/ai/output'

/*
 * What the owner can post a content item with: connected accounts (and whether the plan allows each),
 * pictures and videos made for it, the caption per channel, credits and the plan's accounts-per-post
 * limit. Shared by the full publish page and the quick publish sheet. The server checks everything again
 * when the post is created (createPublication).
 */

export interface PublishAccountOption {
  id: string
  channel: Channel
  name: string
  /** False when the owner's plan does not include this channel (or this account). */
  inPlan: boolean
}

export interface PublishMediaOption {
  id: string
  url: string
  width: number
  height: number
  mimeType: string
  type: string
  /** 'video' = the reel's MP4 (published as a Reel / Short). */
  kind: 'image' | 'video'
  /** Video sound codec found in the file ('mp4a' = AAC), null = silent or a picture. */
  audioCodec: string | null
  /** A saved carousel: every slide's link in order (the option itself is the cover). */
  slides?: string[]
}

export interface PublishOptions {
  accounts: PublishAccountOption[]
  media: PublishMediaOption[]
  captions: Record<Channel, string>
  /** Captions written for each platform of the quick publish sheet. */
  sheetCaptions: Record<SheetChannel, string>
  publishedAccountIds: string[]
  credits: { remaining: number; limit: number } | null
  maxAccounts: number
  planName: string
}

export async function getPublishOptions(item: ContentItem, shop: { name: string; phone?: string | null }): Promise<PublishOptions> {
  const parsed = generatedCopySchema.safeParse(item.generated_copy ?? undefined)
  const copy = item.generated_copy && parsed.success && hasGeneratedCopy(parsed.data) ? parsed.data : null
  const [accounts, media, jobs, billing, carousel] = await Promise.all([
    listSocialAccounts(),
    listMediaForContent(item.id),
    listJobsForContent(item.id),
    getBillingOverview(),
    item.content_type === 'CAROUSEL' ? getCarouselView(item.carousel) : null,
  ])

  // A saved carousel is offered first, as one choice: its cover stands for all slides (the server sends every slide).
  const cover = carousel?.slides[0]
  const carouselOption: PublishMediaOption[] =
    carousel && cover?.url && carousel.slides.every((slide) => slide.url)
      ? [
          {
            id: cover.id,
            url: cover.url,
            ...ASPECT_RATIOS[carousel.aspectRatio],
            mimeType: 'image/png',
            type: 'CAROUSEL',
            kind: 'image',
            audioCodec: null,
            slides: carousel.slides.map((slide) => slide.url!),
          },
        ]
      : []
  const mediaOptions: PublishMediaOption[] = [
    ...carouselOption,
    ...media
      .filter((m) => m.url && m.width && m.height && !needsReview(m.metadata) && (m.metadata as { kind?: string } | null)?.kind !== 'ai_clip')
      .map((m) => ({
        id: m.id,
        url: m.url!,
        width: m.width!,
        height: m.height!,
        mimeType: m.mime_type ?? 'image/png',
        type: m.asset_type,
        kind: m.asset_type === 'VIDEO' ? ('video' as const) : ('image' as const),
        audioCodec: m.asset_type === 'VIDEO' ? (((m.metadata ?? {}) as { audio_codec?: string | null }).audio_codec ?? null) : null,
      })),
  ]

  // Plan rules: channels outside the plan (or accounts over its limit) are shown but cannot be chosen.
  const usable = usableAccountIds(billing.currentPlan, accounts)
  const usage = billing.usage.find((u) => u.feature_key === 'social_publishing')
  return {
    accounts: accounts
      .filter((a) => a.status === 'CONNECTED' && isChannel(a.channel))
      .map((a) => ({ id: a.id, channel: a.channel as Channel, name: a.external_account_name ?? a.channel, inPlan: usable.has(a.id) })),
    media: mediaOptions,
    captions: Object.fromEntries(CHANNELS.map((c) => [c, defaultCaption(c, item, copy)])) as Record<Channel, string>,
    sheetCaptions: Object.fromEntries(SHEET_CHANNELS.map((c) => [c, adaptCaption(c, item, copy, shop)])) as Record<SheetChannel, string>,
    publishedAccountIds: [...new Set(jobs.filter((j) => j.status === 'PUBLISHED' && j.social_account_id).map((j) => j.social_account_id!))],
    credits: usage ? { remaining: usage.remaining, limit: usage.monthly_limit } : null,
    maxAccounts: billing.currentPlan.max_accounts_per_post ?? 1,
    planName: billing.currentPlan.name,
  }
}
