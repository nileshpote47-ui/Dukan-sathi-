import { ArrowLeft, Film, Mic, Music } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { PageHeader } from '@/components/layout/page-header'
import { FoldCard } from '@/components/ui/fold-card'
import { StoryboardEditor } from '@/components/media/storyboard-editor'
import { MusicFoldStatus, MusicPanel } from '@/components/media/music-panel'
import { ReelVideoPanel } from '@/components/media/reel-video-panel'
import { ReelAiVideoPanel } from '@/components/media/ai-clip-panel'
import { VoiceoverPanel } from '@/components/media/voiceover-panel'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { PUBLISHABLE_STATUSES, type ContentStatus } from '@/lib/config/content'
import { isEditable } from '@/lib/content/status'
import { getContentItem } from '@/lib/data/content'
import { currentPartClip, getAssetUrls, readyPartClips, getReelVideo, listAiClips, listPictures } from '@/lib/data/media'
import { splitIntoParts, storyboardKey } from '@/lib/media/ai-video-parts'
import { sumDurations } from '@/lib/media/storyboard'
import { readAiVideoPlan } from '@/lib/services/ai-video'
import { SHOP_PHOTOS_IN_REELS } from '@/lib/config/media'
import { isVideoClipConfigured } from '@/services/video/provider'
import { getBillingOverview } from '@/lib/data/billing'
import { getVoiceoverView } from '@/lib/data/voiceover'
import { voiceoverLanguage, voiceoverText } from '@/lib/media/voiceover-text'
import { stockOptions } from '@/lib/media/stock-options'
import { isVoiceConfigured } from '@/services/voice/provider'
import { DEFAULT_LANGUAGE, isLanguageCode } from '@/lib/config/languages'
import { getVoice } from '@/lib/config/voiceover'
import { getTranslator } from '@/lib/i18n'
import { hasReelCopy } from '@/lib/media/storyboard'
import { storyboardSchema } from '@/lib/validation/media'
import { generatedCopySchema } from '@/services/ai/output'
import { isImageGenerationConfigured } from '@/services/media/provider'
import { proOnly } from '@/components/modes/pro-gate'

export const metadata: Metadata = { title: 'Reel storyboard' }
export const maxDuration = 120

export default async function StoryboardPage({ params }: PageProps<'/dashboard/content/[id]/storyboard'>) {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const { id } = await params
  const [{ business, profile }, item, pictures, billing] = await Promise.all([requireOnboardedBusiness(), getContentItem(id), listPictures(), getBillingOverview()])
  if (!item) notFound()
  if (item.content_type !== 'REEL') redirect(`/dashboard/content/${item.id}`)
  const t = getTranslator(profile?.preferred_language)

  const copy = generatedCopySchema.safeParse(item.generated_copy ?? undefined)
  const saved = item.storyboard ? storyboardSchema.safeParse(item.storyboard) : null
  const storyboard = saved?.success ? saved.data : null

  // Voices are offered (and recommended) for the language the saved voiceover lines are written in.
  const reelLanguage = isLanguageCode(item.language) ? item.language : DEFAULT_LANGUAGE
  const lines = storyboard ? voiceoverText(storyboard) : ''
  const voice = voiceoverLanguage(lines, reelLanguage)

  const [voiceover, video, clips] = await Promise.all([getVoiceoverView(item.voiceover, item.id), getReelVideo(item.id), listAiClips(item.id)])
  const aiUsage = billing.usage.find((row) => row.feature_key === 'ai_video')
  const voiceUsage = billing.usage.find((row) => row.feature_key === 'voiceover')

  // Pictures for the pickers, plus any assigned picture that is older than the picker list.
  const options: { id: string; url: string | null; ai: boolean; video?: boolean }[] = [
    // Older per-scene AI clips (still usable as a scene's picture), then the owner's pictures.
    ...clips.filter((c) => c.sceneId && c.status === 'READY' && c.url).map((c) => ({ id: c.id, url: c.url, ai: true, video: true })),
    ...pictures.map((p) => ({ id: p.id, url: p.url, ai: p.source_type === 'AI_GENERATED' })),
  ]
  const missing = (storyboard?.scenes ?? []).map((s) => s.asset_id).filter((a): a is string => Boolean(a) && !options.some((p) => p.id === a))
  const extra = await getAssetUrls(missing)
  for (const [assetId, url] of Object.entries(extra)) options.push({ id: assetId, url, ai: false })
  // The shop's own photos (uploads) fill scenes without a picture, in the preview and the video.
  const shopPhotoIds = pictures.filter((p) => p.source_type === 'UPLOAD' && p.url).slice(0, SHOP_PHOTOS_IN_REELS).map((p) => p.id)
  // The reel's AI video parts (Premium): each part's video plays behind its scenes without a picture, in the preview
  // and the video. The parts were written from the saved storyboard; when it changed since, they are written again.
  const plan = readAiVideoPlan(item.ai_video_plan)
  const stale = Boolean(plan && storyboard && plan.key !== storyboardKey(storyboard.scenes))
  const sceneNumber = new Map((storyboard?.scenes ?? []).map((s, i) => [s.id, i + 1]))
  const parts = plan?.parts.map((p, i) => {
    const clip = currentPartClip(clips, p.id)
    return {
      id: p.id,
      number: i + 1,
      start: p.start,
      end: p.end,
      scenes: p.scene_ids.map((sceneId) => sceneNumber.get(sceneId)).filter((n): n is number => Boolean(n)),
      summary: p.summary,
      clip: clip && (clip.status === 'GENERATING' || clip.url) ? { id: clip.id, status: clip.status as 'GENERATING' | 'READY', url: clip.url } : null,
    }
  })
  const partClips = readyPartClips(plan?.parts ?? [], clips)
  const editable = isEditable(item.status as ContentStatus)
  const aiAccess = { configured: isVideoClipConfigured(), limit: aiUsage?.monthly_limit ?? 0, remaining: aiUsage?.remaining ?? 0 }
  const aiVideoOpen = aiAccess.configured && aiAccess.limit >= 1
  // A picture deleted since saving is simply unassigned.
  const known = new Set(options.map((p) => p.id))
  const cleaned = storyboard && {
    ...storyboard,
    scenes: storyboard.scenes.map((s) => (s.asset_id && !known.has(s.asset_id) ? { ...s, asset_id: null } : s)),
  }
  const planned = { parts: cleaned ? splitIntoParts(cleaned.scenes).length : 0, seconds: cleaned ? sumDurations(cleaned.scenes) : 0 }

  return (
    <>
      <Link
        href={`/dashboard/content/${item.id}`}
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t('poster.backToContent')}
      </Link>
      <PageHeader title={t('reel.title')} description={t('reel.description', { title: item.title })} />
      <StoryboardEditor
        contentId={item.id}
        initial={cleaned}
        hasCopy={copy.success && hasReelCopy(copy.data)}
        editable={editable}
        businessName={business.business_name}
        pictures={options}
        aiAvailable={isImageGenerationConfigured()}
        voiceoverUrl={voiceover?.url ?? null}
        stock={stockOptions(business.business_category, t)}
        shopPhotoIds={shopPhotoIds}
        partClips={partClips}
        videoPanel={
          <ReelVideoPanel
            contentId={item.id}
            scenes={cleaned?.scenes ?? null}
            urls={{ ...Object.fromEntries(options.filter((p) => p.url).map((p) => [p.id, p.url!])), ...Object.fromEntries(partClips.map((p) => [p.clipId, p.url])) }}
            videoIds={options.filter((p) => p.video).map((p) => p.id)}
            shopPhotoIds={shopPhotoIds}
            partClips={partClips.map(({ clipId, sceneIds }) => ({ clipId, sceneIds }))}
            businessName={business.business_name}
            voiceoverUrl={voiceover?.url ?? null}
            editable={editable}
            canPublish={PUBLISHABLE_STATUSES.includes(item.status as ContentStatus)}
            current={video && { url: video.url, downloadUrl: video.downloadUrl, duration: video.duration, audioCodec: video.audioCodec }}
          />
        }
      />
      {/* Optional extras, folded (owner's request 2026-12-13: one main button, options folded, like Create). */}
      {cleaned && (
        <div className="mt-4 flex flex-col gap-3">
          <FoldCard
            testId="voice-fold"
            icon={<Mic aria-hidden className="size-5" />}
            title={t('voiceover.title')}
            status={voiceover ? t('reel.fold.voiceOn', { name: getVoice(voiceover.voice)?.name ?? '' }) : t('reel.fold.voiceOff')}
          >
            <VoiceoverPanel
              key={voice.language}
              bare
              contentId={item.id}
              available={isVoiceConfigured()}
              remaining={voiceUsage ? voiceUsage.remaining : null}
              hasLines={Boolean(lines)}
              editable={editable}
              current={voiceover}
              language={voice.language}
              fromLines={voice.fromLines}
              reelLanguage={reelLanguage}
            />
          </FoldCard>
          {/* Background music (owner's request 2026-12-14): chosen and kept on the phone, mixed in when the video is made. */}
          <FoldCard testId="music-fold" icon={<Music aria-hidden className="size-5" />} title={t('music.title')} status={<MusicFoldStatus contentId={item.id} />}>
            <MusicPanel bare contentId={item.id} scenes={cleaned.scenes} voiceoverUrl={voiceover?.url ?? null} />
          </FoldCard>
          {editable &&
            (aiVideoOpen ? (
              <FoldCard
                testId="ai-video-fold"
                icon={<Film aria-hidden className="size-5" />}
                title={t('aiVideo.title')}
                status={t('reel.fold.aiVideo')}
                defaultOpen={Boolean(parts?.some((p) => p.clip?.status === 'GENERATING'))}
              >
                <ReelAiVideoPanel bare contentId={item.id} access={aiAccess} parts={parts ?? null} stale={stale} planned={planned} />
              </FoldCard>
            ) : (
              // Not set up (nothing shown) or not on Premium (a one-line note).
              <ReelAiVideoPanel contentId={item.id} access={aiAccess} parts={parts ?? null} stale={stale} planned={planned} />
            ))}
        </div>
      )}
    </>
  )
}
