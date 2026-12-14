/**
 * AI service boundary. The app depends only on these types; provider SDKs live in
 * services/ai/providers/* and never leak into pages, actions or components.
 */
import type { ContentType } from '@/lib/config/content'
import type { LanguageCode } from '@/lib/config/languages'
import type { ContactMethod, PromotionalStyle, Tone } from '@/lib/config/marketing'

/** Everything the app knows about the business that should shape its marketing. */
export interface MarketingContext {
  business: {
    name: string
    category: string
    location?: string
    description?: string
    tagline?: string
    targetCustomers?: string
    phone?: string
    whatsapp?: string
    openingHours?: string
  }
  preferences: {
    language: LanguageCode
    tone?: Tone
    callToAction?: string
    promotionalStyle?: PromotionalStyle
    contactMethod?: ContactMethod
  }
}

/** One content request, as the owner described it. */
export interface ContentRequest {
  contentItemId?: string
  type: ContentType
  title: string
  product?: string
  offer?: string
  price?: string
  description?: string
  notes?: string
  callToAction?: string
  template?: { slug: string; name: string; description?: string; defaultCta?: string; contentType: ContentType }
}

/** Fields of the normalized AI output. Which ones apply depends on the content type. */
export const OUTPUT_FIELDS = ['headline', 'primary_text', 'short_text', 'call_to_action', 'hashtags', 'reel_hook', 'reel_script', 'slide_points'] as const
export type OutputField = (typeof OUTPUT_FIELDS)[number]

/** The app's own normalized response — never a provider's raw object. */
export interface AIContentResponse {
  headline?: string
  primary_text?: string
  short_text?: string
  call_to_action?: string
  hashtags?: string[]
  reel_hook?: string
  reel_script?: string
  /** Carousel: one short line per slide (newline-separated), facts only. */
  slide_points?: string
}

/** How to generate: language, tone, optional owner instructions, and the previous version when regenerating. */
export interface GenerationOptions {
  language: LanguageCode
  tone?: Tone
  instructions?: string
  previous?: AIContentResponse
  /**
   * Chat-style edit (dashboard redesign, 2026-12-06): change `previous` only as the owner's instructions ask and keep
   * the rest. Without it, `previous` asks for a clearly different variation.
   */
  revise?: boolean
}

/** The complete, structured input every provider receives. */
export interface AIContentRequest {
  context: MarketingContext
  request: ContentRequest
  generation: GenerationOptions
}

/**
 * AI video parts (owner's request, 2026-12-05): from the SAVED reel storyboard, what each part (about 8-10 seconds) of
 * the reel's AI video shows. Each part becomes one video (as long as the part) without words; the owner's text and voice go on top.
 */
export interface VideoPartsRequest {
  context: MarketingContext
  reel: { title: string; product?: string; language: LanguageCode }
  /** The reel's parts in order, each with its scenes (owner text from the saved storyboard). */
  parts: { seconds: number; scenes: { onScreenText: string; voiceover: string; visual: string }[] }[]
}

export interface VideoPartsResponse {
  /** One look shared by every part (English), so the parts fit together. */
  look: string
  /** Exactly one per requested part, in order: a short note for the owner (reel language) and the video direction (English). */
  parts: { summary: string; prompt: string }[]
}

/**
 * "लिहायला मदत करा" (Phase 10, Stage C; master prompt 7B): tidy the owner's OWN description of the shop.
 * Only their words and the shop's basic details go in; nothing new may come out.
 */
export interface DescriptionRequest {
  business: { name: string; category: string; location?: string }
  /** The owner's own words (typed or spoken). */
  text: string
  language: LanguageCode
}

export interface DescriptionResponse {
  description: string
}

/**
 * "मला समजलं नाही, विचारा" (Phase 10, Stage D; owner's request 2026-12-08): a short ELI10 answer about ONE setup step,
 * based on the step's written guide and the shop's real details. Never asks for passwords or the code from the phone.
 */
export interface SetupQuestionRequest {
  /** Which step the owner is on (or GENERAL). */
  topic: string
  /** The owner's question, in their own words. */
  question: string
  /** The written guide of the step (the same lines the owner sees). */
  guide: string[]
  shop: { name: string; category: string; location?: string }
  /** Where the shop is in the setup, in plain words (e.g. "Facebook: not started"). */
  progress: string[]
  language: LanguageCode
}

export interface SetupQuestionResponse {
  answer: string
}

/**
 * "Google review ला उत्तर" (competitor features stage 10, owner's choice 2026-12-13): a short, polite reply from the
 * shop to ONE customer review the owner pasted. Only the review, the optional stars and name, and the shop's own saved
 * details go in; the owner checks the reply and posts it on Google themselves. Nothing is stored.
 */
export interface ReviewReplyRequest {
  shop: { name: string; category: string; location?: string; phone?: string }
  /** The customer's review, as the owner pasted it. */
  review: string
  /** The stars the customer gave (1–5), when the owner picked them. */
  stars?: number
  /** The customer's name as Google shows it, when the owner typed it. */
  customerName?: string
  language: LanguageCode
}

export interface ReviewReplyResponse {
  reply: string
}

export interface AIProvider {
  readonly id: string
  readonly model: string
  /** Returns validated, normalized output or throws AIError. */
  generateContent(request: AIContentRequest): Promise<AIContentResponse>
  /** Writes the reel's AI video parts (validated, exactly one per part) or throws AIError. */
  writeVideoParts(request: VideoPartsRequest): Promise<VideoPartsResponse>
  /** Polishes the owner's shop description (validated) or throws AIError. */
  polishDescription(request: DescriptionRequest): Promise<DescriptionResponse>
  /** Answers the owner's setup question in simple words (validated) or throws AIError. */
  answerSetupQuestion(request: SetupQuestionRequest): Promise<SetupQuestionResponse>
  /** Writes a short, polite reply to one customer review (validated) or throws AIError. */
  writeReviewReply(request: ReviewReplyRequest): Promise<ReviewReplyResponse>
}

export interface AIGenerationResult {
  content: AIContentResponse
  provider: string
  model: string
}

export type AIErrorCode =
  | 'not_configured'
  | 'invalid_request'
  | 'timeout'
  | 'unavailable'
  | 'rate_limited'
  /** The provider account has no quota left for this model (e.g. a free plan with limit 0, or no credits): waiting a minute will not help. */
  | 'quota_exceeded'
  | 'blocked'
  | 'invalid_response'
  | 'empty_response'
  | 'unknown'

/** Safe, provider-independent error. The message is for logs only, never for users. */
export class AIError extends Error {
  constructor(
    readonly code: AIErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options)
    this.name = 'AIError'
  }
}
