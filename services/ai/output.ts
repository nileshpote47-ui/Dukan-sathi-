import { z } from 'zod'
import { AI_VIDEO_PARTS } from '@/lib/config/ai-video'
import type { ContentType } from '@/lib/config/content'
import {
  AIError,
  type AIContentResponse,
  type DescriptionResponse,
  type OutputField,
  type ReviewReplyResponse,
  type SetupQuestionResponse,
  type VideoPartsResponse,
} from './types'

/*
 * Output structure per content type. Providers are asked for the type-specific keys
 * (e.g. "promotional_text"), which read naturally in the prompt; the app stores and
 * shows the normalized fields (e.g. "primary_text"). One table drives the prompt,
 * the JSON schema for structured output, validation and the UI layout.
 */

interface OutputSpecField {
  /** Key requested from the model. */
  key: string
  /** Normalized field it maps to. */
  field: OutputField
  maxLength: number
  /** Instruction for the model. */
  description: string
  required: boolean
}

/** Carousel points: one per slide between the cover and the closing slide. */
export const SLIDE_POINTS_MIN = 3
export const SLIDE_POINTS_MAX = 6
const SLIDE_POINT_MAX_LENGTH = 90

const headline = (description: string): OutputSpecField => ({ key: 'headline', field: 'headline', maxLength: 120, description, required: true })
const cta: OutputSpecField = {
  key: 'call_to_action',
  field: 'call_to_action',
  maxLength: 120,
  description: 'One short line telling customers what to do next.',
  required: true,
}
const hashtags: OutputSpecField = {
  key: 'hashtags',
  field: 'hashtags',
  maxLength: 8,
  description: '3 to 6 relevant hashtags for the local market, each starting with #, no spaces.',
  required: false,
}

export const OUTPUT_SPEC: Record<ContentType, OutputSpecField[]> = {
  POST: [
    headline('An attention-grabbing first line, under 12 words.'),
    { key: 'primary_text', field: 'primary_text', maxLength: 1200, description: 'The main post text, 2 to 4 short sentences.', required: true },
    cta,
    hashtags,
  ],
  OFFER: [
    headline('The offer headline, under 10 words.'),
    { key: 'promotional_text', field: 'primary_text', maxLength: 1000, description: 'Short promotional text explaining the offer, 2 to 3 sentences.', required: true },
    { key: 'value_message', field: 'short_text', maxLength: 200, description: 'One line on why this is good value for the customer.', required: true },
    cta,
    hashtags,
  ],
  POSTER: [
    headline('Big poster headline, under 8 words.'),
    { key: 'supporting_text', field: 'primary_text', maxLength: 300, description: 'One or two short lines for the poster body.', required: true },
    { key: 'offer_or_value', field: 'short_text', maxLength: 150, description: 'A short highlight of the offer or value (only from the details given).', required: true },
    cta,
  ],
  WHATSAPP: [
    { key: 'opening', field: 'headline', maxLength: 120, description: 'A friendly greeting line for a WhatsApp message.', required: true },
    { key: 'message', field: 'primary_text', maxLength: 1000, description: 'The WhatsApp message body, conversational, 2 to 4 short sentences.', required: true },
    cta,
  ],
  REEL: [
    { key: 'hook', field: 'reel_hook', maxLength: 200, description: 'The first spoken/on-screen line that stops scrolling, under 12 words.', required: true },
    {
      key: 'short_script',
      field: 'reel_script',
      maxLength: 1500,
      description: 'A short reel script: 3 to 5 short sentences in one paragraph (what to say or show), for a 15–30 second video.',
      required: true,
    },
    cta,
  ],
  CAROUSEL: [
    headline('The cover slide line that makes people swipe, under 8 words.'),
    {
      key: 'slides',
      field: 'slide_points',
      maxLength: SLIDE_POINTS_MAX,
      description: `A list of ${SLIDE_POINTS_MIN} to ${SLIDE_POINTS_MAX} short lines, one per slide, each under 12 words: benefits, uses or reasons to visit, only from the details given.`,
      required: true,
    },
    { key: 'caption', field: 'primary_text', maxLength: 1200, description: 'The post caption under the carousel, 2 to 3 short sentences.', required: true },
    cta,
    hashtags,
  ],
  FESTIVAL: [
    { key: 'greeting', field: 'headline', maxLength: 150, description: 'A warm festival greeting line.', required: true },
    { key: 'promotion', field: 'primary_text', maxLength: 1000, description: 'The festival promotion text, 2 to 3 sentences.', required: true },
    cta,
  ],
  OTHER: [
    headline('A clear headline, under 12 words.'),
    { key: 'primary_text', field: 'primary_text', maxLength: 1200, description: 'The main text, 2 to 4 short sentences.', required: true },
    cta,
  ],
}

/** Normalized fields shown for a content type, in display order. */
export const outputFieldsFor = (type: ContentType): OutputField[] => OUTPUT_SPEC[type].map((s) => s.field)

/** JSON Schema for structured output (responseJsonSchema). */
export function outputJsonSchema(type: ContentType) {
  const properties: Record<string, unknown> = {}
  for (const spec of OUTPUT_SPEC[type]) {
    properties[spec.key] =
      spec.field === 'hashtags'
        ? { type: 'array', items: { type: 'string' }, maxItems: spec.maxLength, description: spec.description }
        : spec.field === 'slide_points'
          ? { type: 'array', items: { type: 'string', maxLength: SLIDE_POINT_MAX_LENGTH }, minItems: 1, maxItems: spec.maxLength, description: spec.description }
          : // maxLength bounds the reply, so a runaway answer cannot run until the deadline.
          { type: 'string', maxLength: spec.maxLength, description: spec.description }
  }
  return {
    type: 'object',
    properties,
    required: OUTPUT_SPEC[type].filter((s) => s.required).map((s) => s.key),
    additionalProperties: false,
  }
}

/** Text clean-up: trims, collapses 3+ blank lines, removes stray markdown bold markers. */
/** A stray "_" inside a Devanagari word (seen in AI output: "मिळ_ते") is removed; #hashtags keep theirs. */
const joinDevanagari = (value: string) =>
  value.replace(/\S+/g, (word) => (word.startsWith('#') ? word : word.replace(/(?<=[\u0900-\u097F])_+(?=[\u0900-\u097F])/g, '')))

const tidy = (value: string) =>
  joinDevanagari(
    value
      .replace(/\r\n/g, '\n')
      .replace(/\*\*/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  )

function normalizeHashtags(raw: unknown): string[] | undefined {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[\s,]+/) : []
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of list) {
    if (typeof item !== 'string') continue
    const word = item.replace(/^#+/, '').replace(/[\s#.,!?;:'"()]+/g, '')
    if (!word || word.length > 40) continue
    const tag = `#${word}`
    if (seen.has(tag.toLowerCase())) continue
    seen.add(tag.toLowerCase())
    result.push(tag)
    if (result.length === 8) break
  }
  return result.length ? result : undefined
}

/**
 * Carousel points as stored: one cleaned line per slide (list markers and numbering removed),
 * at most SLIDE_POINTS_MAX lines, each cut at a word boundary. Accepts a list or newline text.
 */
export function normalizeSlidePoints(raw: unknown): string | undefined {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/\n+/) : []
  const lines: string[] = []
  for (const item of list) {
    if (typeof item !== 'string') continue
    const line = tidy(item)
      .replace(/\s+/g, ' ')
      .replace(/^(?:[-•*·]+|\(?\d{1,2}[.):]|\(?[०-९]{1,2}[.):])\s*/u, '')
      .trim()
    if (!line) continue
    lines.push(line.length > SLIDE_POINT_MAX_LENGTH ? `${line.slice(0, SLIDE_POINT_MAX_LENGTH).replace(/\s+\S*$/, '')}…` : line)
    if (lines.length === SLIDE_POINTS_MAX) break
  }
  return lines.length ? lines.join('\n') : undefined
}

/**
 * Turn a provider's raw output (JSON text or object) into a validated AIContentResponse
 * for the content type. Throws AIError('empty_response' | 'invalid_response').
 */
export function normalizeAIOutput(type: ContentType, raw: unknown): AIContentResponse {
  let data: unknown = raw
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim()
    if (!text) throw new AIError('empty_response', 'Provider returned empty text')
    try {
      data = JSON.parse(text)
    } catch (cause) {
      throw new AIError('invalid_response', 'Provider returned text that is not JSON', { cause })
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AIError('invalid_response', 'Provider output is not an object')
  }

  const source = data as Record<string, unknown>
  const result: AIContentResponse = {}
  for (const spec of OUTPUT_SPEC[type]) {
    const value = source[spec.key]
    if (spec.field === 'hashtags') {
      const tags = normalizeHashtags(value)
      if (tags) result.hashtags = tags
      continue
    }
    if (spec.field === 'slide_points') {
      const points = normalizeSlidePoints(value)
      if (!points && spec.required) throw new AIError('invalid_response', `Missing field "${spec.key}"`)
      if (points) result.slide_points = points
      continue
    }
    if (value === undefined || value === null || value === '') {
      if (spec.required) throw new AIError('invalid_response', `Missing field "${spec.key}"`)
      continue
    }
    if (typeof value !== 'string') throw new AIError('invalid_response', `Field "${spec.key}" is not text`)
    const text = tidy(value)
    if (!text && spec.required) throw new AIError('invalid_response', `Field "${spec.key}" is empty`)
    // Over-long output is cut at a word boundary rather than rejected.
    result[spec.field as Exclude<OutputField, 'hashtags' | 'slide_points'>] =
      text.length > spec.maxLength ? `${text.slice(0, spec.maxLength).replace(/\s+\S*$/, '')}…` : text
  }

  if (Object.keys(result).length === 0) throw new AIError('empty_response', 'Provider output had no usable fields')
  return result
}

/** JSON schema for the AI video parts (exactly `count` parts). */
export function videoPartsJsonSchema(count: number) {
  return {
    type: 'object',
    properties: {
      look: { type: 'string', description: 'One shared look for every part, in English' },
      parts: {
        type: 'array',
        minItems: count,
        maxItems: count,
        items: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: "What this part's video shows, for the owner, in the reel's language" },
            video_prompt: { type: 'string', description: "The part's video direction for the video model, in English" },
          },
          required: ['summary', 'video_prompt'],
        },
      },
    },
    required: ['look', 'parts'],
  }
}

const oneLine = (value: string, max: number) => {
  const text = tidy(value).replace(/\s+/g, ' ')
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, '')}…` : text
}

/**
 * A provider's raw AI video parts (JSON text or object) → exactly `count` parts with a note and a direction each,
 * on one line and within the limits. Throws AIError('empty_response' | 'invalid_response').
 */
export function normalizeVideoParts(raw: unknown, count: number): VideoPartsResponse {
  let data: unknown = raw
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim()
    if (!text) throw new AIError('empty_response', 'Provider returned empty text')
    try {
      data = JSON.parse(text)
    } catch (cause) {
      throw new AIError('invalid_response', 'Provider returned text that is not JSON', { cause })
    }
  }
  const source = data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : null
  if (!source || !Array.isArray(source.parts)) throw new AIError('invalid_response', 'Video parts are not a list')
  if (source.parts.length !== count) throw new AIError('invalid_response', `Expected ${count} video parts, got ${source.parts.length}`)
  const parts = source.parts.map((part, i) => {
    const item = part && typeof part === 'object' ? (part as Record<string, unknown>) : {}
    const summary = typeof item.summary === 'string' ? oneLine(item.summary, AI_VIDEO_PARTS.summaryMax) : ''
    const prompt = typeof item.video_prompt === 'string' ? oneLine(item.video_prompt, AI_VIDEO_PARTS.promptMax) : ''
    if (!summary || !prompt) throw new AIError('invalid_response', `Video part ${i + 1} is incomplete`)
    return { summary, prompt }
  })
  const look = typeof source.look === 'string' ? oneLine(source.look, AI_VIDEO_PARTS.lookMax) : ''
  return { look, parts }
}

/**
 * Generated copy as stored on content_items.generated_copy and edited by the owner.
 * Validated on every save (the DB also limits the size).
 */
export const generatedCopySchema = z
  .object({
    headline: z.string().trim().max(150).optional(),
    primary_text: z.string().trim().max(1500).optional(),
    short_text: z.string().trim().max(250).optional(),
    call_to_action: z.string().trim().max(150).optional(),
    hashtags: z.array(z.string().trim().min(2).max(41).regex(/^#\S+$/)).max(8).optional(),
    reel_hook: z.string().trim().max(250).optional(),
    reel_script: z.string().trim().max(2000).optional(),
    // One line per slide; the owner may edit, add or remove lines (cleaned on save).
    slide_points: z
      .string()
      .max(1200)
      .optional()
      .transform((v) => (v === undefined ? undefined : normalizeSlidePoints(v))),
  })
  .strict()
  .transform((copy) => {
    // Drop empty strings so an emptied field is not stored as "".
    const clean: AIContentResponse = {}
    for (const [key, value] of Object.entries(copy)) {
      if (Array.isArray(value) ? value.length : value) (clean as Record<string, unknown>)[key] = value
    }
    return clean
  })

export const hasGeneratedCopy = (copy: AIContentResponse | null | undefined) => Boolean(copy && Object.keys(copy).length)

/** Plain text version of the copy (for "Copy text"), in display order for the content type. */
export function copyToPlainText(type: ContentType, copy: AIContentResponse): string {
  return outputFieldsFor(type)
    .map((field) => (field === 'hashtags' ? copy.hashtags?.join(' ') : copy[field]))
    .filter(Boolean)
    .join('\n\n')
}

/** Most a polished shop description may be (the business description column allows 1000). */
export const DESCRIPTION_MAX = 600

export function descriptionJsonSchema() {
  return {
    type: 'object',
    properties: { description: { type: 'string', description: "The owner's description, tidied, in the requested language" } },
    required: ['description'],
  }
}

/** Validates the polished description: plain text, not empty, within the limit. */
export function normalizeDescription(raw: unknown): DescriptionResponse {
  let data: unknown = raw
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim()
    if (!text) throw new AIError('empty_response', 'Provider returned empty text')
    try {
      data = JSON.parse(text)
    } catch (cause) {
      throw new AIError('invalid_response', 'Provider returned text that is not JSON', { cause })
    }
  }
  const value = data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>).description : undefined
  // Within DESCRIPTION_MAX including the "…" when it has to be cut (the owner checks it before saving).
  const description = typeof value === 'string' ? oneLine(value, DESCRIPTION_MAX - 1) : ''
  if (!description) throw new AIError('invalid_response', 'Description is empty')
  return { description }
}

/** Longest setup answer shown to the owner. */
export const SETUP_ANSWER_MAX = 700

export function setupAnswerJsonSchema() {
  return {
    type: 'object',
    properties: { answer: { type: 'string', description: 'A short, simple answer in the requested language' } },
    required: ['answer'],
  }
}

/** Validates a setup answer: plain text, not empty, within the limit (line breaks kept for numbered steps). */
export function normalizeSetupAnswer(raw: unknown): SetupQuestionResponse {
  let data: unknown = raw
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim()
    if (!text) throw new AIError('empty_response', 'Provider returned empty text')
    try {
      data = JSON.parse(text)
    } catch (cause) {
      throw new AIError('invalid_response', 'Provider returned text that is not JSON', { cause })
    }
  }
  const value = data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>).answer : undefined
  const answer =
    typeof value === 'string'
      ? value
          .replace(/\r/g, '')
          .split('\n')
          .map((l) => l.replace(/[*#`_]+/g, '').replace(/\s+/g, ' ').trim())
          .filter(Boolean)
          .join('\n')
      : ''
  if (!answer) throw new AIError('invalid_response', 'Answer is empty')
  return { answer: answer.length > SETUP_ANSWER_MAX ? `${answer.slice(0, SETUP_ANSWER_MAX - 1).trimEnd()}…` : answer }
}

/** Longest review reply shown to the owner (Google allows much more; a reply this long is already too long to read). */
export const REVIEW_REPLY_MAX = 600

export function reviewReplyJsonSchema() {
  return {
    type: 'object',
    properties: { reply: { type: 'string', description: "The shop's reply to the review, in the requested language" } },
    required: ['reply'],
  }
}

/** Validates a review reply: plain text on one line, not empty, within the limit (the owner checks it before posting). */
export function normalizeReviewReply(raw: unknown): ReviewReplyResponse {
  let data: unknown = raw
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim()
    if (!text) throw new AIError('empty_response', 'Provider returned empty text')
    try {
      data = JSON.parse(text)
    } catch (cause) {
      throw new AIError('invalid_response', 'Provider returned text that is not JSON', { cause })
    }
  }
  const value = data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>).reply : undefined
  const reply = typeof value === 'string' ? oneLine(value.replace(/[*#`]+/g, ''), REVIEW_REPLY_MAX - 1) : ''
  if (!reply) throw new AIError('invalid_response', 'Reply is empty')
  return { reply }
}
