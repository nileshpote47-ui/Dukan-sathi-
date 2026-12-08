import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import type { ContentType } from '@/lib/config/content'
import { getAssetUrls } from '@/lib/data/media'
import { log } from '@/lib/observability/log'
import { defaultCaption } from '@/lib/publishing/compose'
import { createClient } from '@/lib/supabase/server'
import { generatedCopySchema } from '@/services/ai/output'
import { readyPostKind, type ReadyPostKind } from '@/lib/ideas/ready-kind'

export type { ReadyPostKind }

/*
 * Home › "Today's ready post" (dashboard redesign, 2026-12-06): the one post the owner can send today,
 * from their own saved content only. First the newest content marked Ready (not posted yet), else the
 * newest AI draft of the last two weeks. Nothing is generated here; when there is no such post, Home
 * shows today's idea instead and AI runs only when the owner taps "Make it".
 */

export interface ReadyPost {
  id: string
  title: string
  kind: ReadyPostKind
  contentType: ContentType
  status: string
  /** The start of the caption the post would go out with. */
  text: string
  /** The whole WhatsApp text, to copy or share from the owner's phone (Lite's "आजची पोस्ट"). */
  shareText: string
  pictureUrl: string | null
}

const DRAFT_MAX_AGE_DAYS = 14
const COLUMNS = 'id, title, content_type, status, product_name, offer_text, description, call_to_action, price, generated_copy, updated_at'

export async function getTodaysReadyPost(now = new Date()): Promise<ReadyPost | null> {
  const user = await requireUser()
  const supabase = await createClient()
  const since = new Date(now.getTime() - DRAFT_MAX_AGE_DAYS * 86_400_000).toISOString()

  const [ready, draft] = await Promise.all([
    supabase.from('content_items').select(COLUMNS).eq('owner_id', user.id).eq('status', 'READY').order('updated_at', { ascending: false }).limit(1),
    supabase
      .from('content_items')
      .select(COLUMNS)
      .eq('owner_id', user.id)
      .eq('status', 'DRAFT')
      .not('generated_copy', 'is', null)
      .gte('updated_at', since)
      .order('updated_at', { ascending: false })
      .limit(1),
  ])
  // A convenience card: on a read error Home shows today's idea instead of failing.
  if (ready.error) log.error('[home] ready post', ready.error.code)
  if (draft.error) log.error('[home] draft post', draft.error.code)
  const item = ready.data?.[0] ?? draft.data?.[0]
  if (!item) return null

  const copy = generatedCopySchema.safeParse(item.generated_copy ?? undefined)
  const caption = defaultCaption('FACEBOOK', item, copy.success ? copy.data : null)
  const shareText = defaultCaption('WHATSAPP', item, copy.success ? copy.data : null)

  // The newest ready picture, poster or slide made for this post.
  const { data: media } = await supabase
    .from('media_assets')
    .select('id')
    .eq('owner_id', user.id)
    .eq('content_item_id', item.id)
    .eq('status', 'READY')
    .in('asset_type', ['POSTER', 'IMAGE'])
    .order('created_at', { ascending: false })
    .limit(1)
  const pictureId = media?.[0]?.id
  const urls = pictureId ? await getAssetUrls([pictureId]) : {}

  return {
    id: item.id,
    title: item.title,
    kind: readyPostKind(item),
    contentType: item.content_type as ContentType,
    status: item.status,
    text: caption.length > 220 ? `${caption.slice(0, 217).trimEnd()}…` : caption,
    shareText,
    pictureUrl: pictureId ? (urls[pictureId] ?? null) : null,
  }
}
