import { CHANNEL_RULES, PUBLISHING_LIMITS, acceptsVideo, needsVideo, type Channel } from '@/lib/config/publishing'
import { ownerFactLines } from '@/lib/content/owner-facts'
import type { MessageKey } from '@/lib/i18n'
import type { AIContentResponse } from '@/services/ai/types'

/*
 * Channel output and validation, shared by the publish page (preview, instant feedback) and the
 * server (the real check before a job is created). Pure functions; limits come from
 * CHANNEL_RULES (lib/config/publishing.ts).
 */

interface ContentForCaption {
  title: string
  product_name: string | null
  offer_text: string | null
  description: string | null
  call_to_action: string | null
  price: string | null
}

const clean = (value: string | null | undefined) => value?.trim() || ''

/** A ready-to-edit caption from the saved AI copy, or from the owner's own details when there is none. */
export function defaultCaption(channel: Channel, item: ContentForCaption, copy: AIContentResponse | null): string {
  let parts: string[]
  if (copy) {
    // The owner's product, offer and price always appear exactly as typed: added after the AI
    // text only when the AI did not already include them (nothing duplicated, nothing invented).
    // Reels: the hook and the short script are the caption's text.
    const aiText = [clean(copy.headline), clean(copy.primary_text), clean(copy.short_text), clean(copy.reel_hook), clean(copy.reel_script)].filter(Boolean)
    const facts = ownerFactLines(item, aiText.join('\n')).join('\n')
    parts = [...aiText, facts, clean(copy.call_to_action) || clean(item.call_to_action)]
  } else {
    parts = [clean(item.product_name) || clean(item.title), clean(item.offer_text), clean(item.price), clean(item.description), clean(item.call_to_action)]
  }
  let caption = parts.filter(Boolean).join('\n\n')
  // Hashtags help on Instagram/Facebook; Google Business Profile and WhatsApp do not use them.
  if (copy?.hashtags?.length && (channel === 'INSTAGRAM' || channel === 'FACEBOOK')) caption += `\n\n${copy.hashtags.join(' ')}`
  const max = CHANNEL_RULES[channel].maxCaption
  return caption.length > max ? caption.slice(0, max) : caption
}

/** Platforms the quick publish sheet offers (dashboard redesign, owner's request 2026-12-06). */
export const SHEET_CHANNELS = ['FACEBOOK', 'INSTAGRAM', 'WHATSAPP'] as const
export type SheetChannel = (typeof SHEET_CHANNELS)[number]

/** Facebook posts read best with a few hashtags; Instagram may use up to its limit. */
const FACEBOOK_HASHTAGS = 5
/** A WhatsApp message is read on a phone screen: the AI text is cut at a sentence near this length. */
const WHATSAPP_TEXT_MAX = 320

const shorten = (text: string, max: number) => {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('। '), cut.lastIndexOf('\n'))
  return end > max / 2 ? cut.slice(0, end + 1).trim() : `${cut.trimEnd()}…`
}

/**
 * The same post written for each platform, from the saved copy and the owner's own details (nothing new
 * is invented): Facebook keeps the full text with a few hashtags; Instagram the full text with all hashtags
 * (up to its limit); WhatsApp a short message with a bold first line, the owner's offer and price exactly as
 * typed, the call to action and the shop's name, and no hashtags.
 */
export function adaptCaption(
  channel: SheetChannel,
  item: ContentForCaption,
  copy: AIContentResponse | null,
  shop: { name: string; phone?: string | null },
): string {
  if (channel === 'FACEBOOK') return defaultCaption('FACEBOOK', item, copy ? { ...copy, hashtags: copy.hashtags?.slice(0, FACEBOOK_HASHTAGS) } : null)
  if (channel === 'INSTAGRAM') {
    const max = CHANNEL_RULES.INSTAGRAM.maxHashtags ?? 30
    return defaultCaption('INSTAGRAM', item, copy ? { ...copy, hashtags: copy.hashtags?.slice(0, max) } : null)
  }
  const headline = clean(copy?.headline) || clean(item.product_name) || clean(item.title)
  const body = shorten(clean(copy?.short_text) || clean(copy?.primary_text) || clean(item.description), WHATSAPP_TEXT_MAX)
  const facts = ownerFactLines(item, [headline, body].join('\n'))
  const cta = clean(copy?.call_to_action) || clean(item.call_to_action)
  const signature = [shop.name.trim(), clean(shop.phone)].filter(Boolean).join(' · ')
  const parts = [headline ? `*${headline.replace(/\*/g, '')}*` : '', body, ...facts, cta, signature ? `— ${signature}` : '']
  const text = parts.filter(Boolean).join('\n\n')
  return text.length > CHANNEL_RULES.WHATSAPP.maxCaption ? text.slice(0, CHANNEL_RULES.WHATSAPP.maxCaption) : text
}

export const countHashtags = (text: string) => (text.match(/(^|\s)#[\p{L}\p{N}_]+/gu) ?? []).length
export const countMentions = (text: string) => (text.match(/(^|\s)@[\w.]+/g) ?? []).length

export interface MediaInfo {
  width: number
  height: number
  mimeType: string
  /** 'video' = the reel's MP4 (default: a picture). */
  kind?: 'image' | 'video'
  /** Video sound codec as found in the file ('mp4a' = AAC, 'Opus'), null = silent. */
  audioCodec?: string | null
}

export interface PublishDraft {
  channel: Channel
  caption: string
  media: MediaInfo | null
  scheduledFor: Date | null
  now?: Date
  whatsapp?: { templateChosen: boolean; params: string[]; paramCount: number; recipients: number; needsImage: boolean } | null
}

export interface ValidationIssue {
  key: MessageKey
  values?: Record<string, string | number>
}

/** Everything that would make the platform refuse the post, checked before a job exists. */
export function validateDraft(draft: PublishDraft): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const rules = CHANNEL_RULES[draft.channel]
  const caption = draft.caption.trim()
  const now = draft.now ?? new Date()

  const video = draft.media?.kind === 'video'
  if (needsVideo(draft.channel) && !video) {
    issues.push({ key: 'publishing.validation.needsVideo' })
    return issues
  }
  if (video && !acceptsVideo(draft.channel)) {
    issues.push({ key: 'publishing.validation.noVideo' })
    return issues
  }
  // Instagram accepts AAC sound only (a video made in a browser without an AAC encoder has Opus sound).
  if (video && draft.channel === 'INSTAGRAM' && draft.media?.audioCodec && draft.media.audioCodec !== 'mp4a') {
    issues.push({ key: 'publishing.validation.instagramSound' })
  }

  if (rules.media === 'template') {
    const wa = draft.whatsapp
    if (!wa?.templateChosen) issues.push({ key: 'publishing.validation.chooseTemplate' })
    else {
      if (wa.params.length !== wa.paramCount || wa.params.some((p) => !p.trim())) issues.push({ key: 'publishing.validation.fillParams' })
      if (wa.params.some((p) => p.length > 200 || /[\n\t]|\s{4,}/.test(p))) issues.push({ key: 'publishing.validation.paramFormat' })
      if (wa.needsImage && !draft.media) issues.push({ key: 'publishing.validation.needsImage' })
    }
    if (!wa?.recipients) issues.push({ key: 'publishing.validation.chooseRecipients' })
    if ((wa?.recipients ?? 0) > PUBLISHING_LIMITS.whatsappMaxRecipients) {
      issues.push({ key: 'publishing.validation.tooManyRecipients', values: { max: PUBLISHING_LIMITS.whatsappMaxRecipients } })
    }
  } else {
    if (!caption && !(draft.channel === 'FACEBOOK' && draft.media)) issues.push({ key: 'publishing.validation.captionRequired' })
    if (caption.length > rules.maxCaption) issues.push({ key: 'publishing.validation.captionTooLong', values: { max: rules.maxCaption } })
    if (rules.maxHashtags !== undefined && countHashtags(caption) > rules.maxHashtags) {
      issues.push({ key: 'publishing.validation.tooManyHashtags', values: { max: rules.maxHashtags } })
    }
    if (rules.maxMentions !== undefined && countMentions(caption) > rules.maxMentions) {
      issues.push({ key: 'publishing.validation.tooManyMentions', values: { max: rules.maxMentions } })
    }
    if (rules.media === 'image' && !draft.media) issues.push({ key: 'publishing.validation.needsImage' })
  }

  if (draft.media && !video && rules.aspect) {
    const ratio = draft.media.width / draft.media.height
    if (ratio < rules.aspect.min - 0.005 || ratio > rules.aspect.max + 0.005) issues.push({ key: 'publishing.validation.aspect' })
  }

  if (draft.scheduledFor) {
    const lead = draft.scheduledFor.getTime() - now.getTime()
    if (Number.isNaN(lead) || lead < PUBLISHING_LIMITS.minLeadMinutes * 60_000) {
      issues.push({ key: 'publishing.validation.scheduleTooSoon', values: { minutes: PUBLISHING_LIMITS.minLeadMinutes } })
    } else if (lead > PUBLISHING_LIMITS.maxDaysAhead * 86_400_000) {
      issues.push({ key: 'publishing.validation.scheduleTooFar', values: { days: PUBLISHING_LIMITS.maxDaysAhead } })
    }
  }
  return issues
}

/** Shown text of a WhatsApp template with the owner's values filled in. */
export const fillTemplate = (body: string, params: string[]) =>
  body.replace(/\{\{\s*(\d+)\s*\}\}/g, (_, n: string) => params[Number(n) - 1]?.trim() || `{{${n}}}`)

/** A queued job whose time is still ahead is shown as "Scheduled". */
export const isScheduledLater = (status: string, scheduledFor: string | null | undefined, now = Date.now()) =>
  status === 'QUEUED' && Boolean(scheduledFor) && Date.parse(scheduledFor!) > now

/** A planned content date far enough ahead to pre-fill the schedule field. */
export const isSchedulableDate = (iso: string | null | undefined, now = Date.now()) =>
  Boolean(iso) && Date.parse(iso!) > now + 5 * 60_000
