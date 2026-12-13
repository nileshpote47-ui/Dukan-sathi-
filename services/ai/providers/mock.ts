import type { ContentType } from '@/lib/config/content'
import type { LanguageCode } from '@/lib/config/languages'
import { normalizeAIOutput, normalizeDescription, normalizeReviewReply, normalizeSetupAnswer, normalizeVideoParts, OUTPUT_SPEC } from '../output'
import {
  AIError,
  type AIContentRequest,
  type AIContentResponse,
  type AIProvider,
  type DescriptionRequest,
  type DescriptionResponse,
  type ReviewReplyRequest,
  type ReviewReplyResponse,
  type SetupQuestionRequest,
  type SetupQuestionResponse,
  type VideoPartsRequest,
  type VideoPartsResponse,
} from '../types'

const SETUP_ANSWER_NOTES: Record<LanguageCode, string> = {
  en: 'Test answer. First do this:',
  mr: 'चाचणी उत्तर. आधी हे करा:',
  hi: 'परीक्षण उत्तर. पहले यह करें:',
}

/**
 * Deterministic provider for automated tests (AI_PROVIDER=mock). No network, no cost.
 * Output is built only from the request (so it never invents prices or offers) and is
 * clearly marked as test output.
 *
 * Failure simulation: put a marker in the owner's instructions, or set AI_MOCK_SCENARIO:
 *   [mock:fail] [mock:timeout] [mock:rate-limit] [mock:malformed] [mock:empty] [mock:blocked]
 * AI video parts: "[mock:parts-fail]" in a scene's "what to show" fails the writing. Each part's direction repeats its
 * scenes' "what to show", so the video test markers ([mock:fail], [mock:blocked]) reach the mock video maker.
 */

const PHRASES: Record<LanguageCode, { hello: string; visit: string; another: string; at: string; offer: string }> = {
  en: { hello: 'Hello from', visit: 'Visit us today', another: 'New version', at: 'at', offer: 'Offer' },
  mr: { hello: 'नमस्कार, आपले', visit: 'आजच भेट द्या', another: 'नवीन आवृत्ती', at: 'येथे', offer: 'ऑफर' },
  hi: { hello: 'नमस्ते, आपका', visit: 'आज ही आइए', another: 'नया संस्करण', at: 'पर', offer: 'ऑफ़र' },
}

/** Test replies, built only from the request: thanks (or sorry for 1-3 stars), the name if given, the shop's name. */
const REVIEW_REPLIES: Record<LanguageCode, { thanks: string; sorry: string; test: string }> = {
  en: { thanks: 'Thank you for your kind words', sorry: 'We are sorry about your experience; please talk to us', test: '(test reply)' },
  mr: { thanks: 'तुमच्या छान शब्दांसाठी धन्यवाद', sorry: 'तुम्हाला त्रास झाला याबद्दल माफ करा; कृपया आमच्याशी बोला', test: '(चाचणी उत्तर)' },
  hi: { thanks: 'आपके अच्छे शब्दों के लिए धन्यवाद', sorry: 'आपको परेशानी हुई, इसके लिए माफ़ी; कृपया हमसे बात करें', test: '(परीक्षण उत्तर)' },
}

const PART_NOTES: Record<LanguageCode, string> = { en: 'Part', mr: 'भाग', hi: 'भाग' }

const SCENARIOS = ['fail', 'timeout', 'rate-limit', 'malformed', 'empty', 'blocked'] as const
type Scenario = (typeof SCENARIOS)[number]

function scenarioFor(request: AIContentRequest): Scenario | null {
  const marker = request.generation.instructions?.match(/\[mock:([a-z-]+)\]/)?.[1] ?? process.env.AI_MOCK_SCENARIO
  return SCENARIOS.find((s) => s === marker) ?? null
}

export class MockProvider implements AIProvider {
  readonly id = 'mock'
  readonly model = 'mock-1'

  constructor(private readonly delayMs = Number(process.env.AI_MOCK_DELAY_MS ?? 400)) {}

  async generateContent(request: AIContentRequest): Promise<AIContentResponse> {
    if (this.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, this.delayMs))

    switch (scenarioFor(request)) {
      case 'fail':
        throw new AIError('unavailable', 'Mock provider simulated an outage')
      case 'timeout':
        throw new AIError('timeout', 'Mock provider simulated a timeout')
      case 'rate-limit':
        throw new AIError('rate_limited', 'Mock provider simulated a rate limit')
      case 'blocked':
        throw new AIError('blocked', 'Mock provider simulated a blocked response')
      case 'malformed':
        return normalizeAIOutput(request.request.type, '{"unexpected": true')
      case 'empty':
        return normalizeAIOutput(request.request.type, '   ')
    }

    return normalizeAIOutput(request.request.type, JSON.stringify(this.raw(request)))
  }

  async writeVideoParts({ context, reel, parts }: VideoPartsRequest): Promise<VideoPartsResponse> {
    if (this.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, this.delayMs))
    if (parts.some((p) => p.scenes.some((s) => s.visual.includes('[mock:parts-fail]')))) throw new AIError('unavailable', 'Mock provider simulated an outage')
    const raw = {
      look: `Bright natural light in ${context.business.name}, a small, tidy Indian shop (mock).`,
      parts: parts.map((part, i) => ({
        summary: `${PART_NOTES[reel.language]} ${i + 1}: ${part.scenes[0]?.onScreenText || reel.title}`,
        video_prompt: `Mock part ${i + 1} of ${parts.length}, ${Math.round(part.seconds)} s: ${part.scenes.map((s) => s.visual).join('; ')}. Slow push-in.`,
      })),
    }
    return normalizeVideoParts(JSON.stringify(raw), parts.length)
  }

  /** Tidies the owner's words only: spaces, first letter, a full stop. Adds nothing (like the real rule). */
  async polishDescription({ text }: DescriptionRequest): Promise<DescriptionResponse> {
    if (this.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, this.delayMs))
    if (text.includes('[mock:fail]')) throw new AIError('unavailable', 'Mock provider simulated an outage')
    const tidy = text.replace(/\s+/g, ' ').trim()
    const sentence = tidy.charAt(0).toUpperCase() + tidy.slice(1)
    return normalizeDescription(JSON.stringify({ description: /[.!?।]$/.test(sentence) ? sentence : `${sentence}.` }))
  }

  /** Answers from the step's own guide only (its first line), clearly marked as a test answer. */
  async answerSetupQuestion({ question, guide, language }: SetupQuestionRequest): Promise<SetupQuestionResponse> {
    if (this.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, this.delayMs))
    if (question.includes('[mock:fail]')) throw new AIError('unavailable', 'Mock provider simulated an outage')
    return normalizeSetupAnswer(JSON.stringify({ answer: `${SETUP_ANSWER_NOTES[language]}\n${guide[0] ?? ''}`.trim() }))
  }

  /** "[mock:fail]" in the review simulates an outage. */
  async writeReviewReply({ shop, review, stars, customerName, language }: ReviewReplyRequest): Promise<ReviewReplyResponse> {
    if (this.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, this.delayMs))
    if (review.includes('[mock:fail]')) throw new AIError('unavailable', 'Mock provider simulated an outage')
    const words = REVIEW_REPLIES[language]
    const name = customerName ? `${customerName}, ` : ''
    const body = stars && stars <= 3 ? words.sorry : words.thanks
    const phone = stars && stars <= 3 && shop.phone ? ` ${shop.phone}.` : '.'
    return normalizeReviewReply(JSON.stringify({ reply: `${name}${body}${phone} - ${shop.name} ${words.test}` }))
  }

  /** Raw output with the provider-facing keys for the content type. */
  private raw({ context, request, generation }: AIContentRequest): Record<string, unknown> {
    const p = PHRASES[generation.language]
    // A chat-style edit keeps the text (only "shorter" changes in the mock); a regeneration is marked as a new version.
    const variation = generation.previous && !generation.revise ? `${p.another}: ` : ''
    const short = /short|छोट|लहान/i.test(generation.instructions ?? '')
    const subject = request.product ?? request.title
    const tone = generation.tone ?? context.preferences.tone ?? 'friendly'
    const offer = request.offer ? ` ${p.offer}: ${request.offer}.` : ''
    const price = request.price ? ` ${request.price}.` : ''
    const body = short
      ? `${variation}${subject}.${offer}`
      : `${variation}${p.hello} ${context.business.name}: ${subject} ${p.at} ${context.business.location ?? context.business.name}.${offer}${price} [mock ${tone}]`
    const cta = request.callToAction ?? request.template?.defaultCta ?? context.preferences.callToAction ?? p.visit

    const values: Record<string, unknown> = {}
    for (const spec of OUTPUT_SPEC[request.type as ContentType]) {
      if (spec.field === 'hashtags') values[spec.key] = ['#' + context.business.name.replace(/\s+/g, ''), '#LocalShop']
      else if (spec.field === 'call_to_action') values[spec.key] = cta
      else if (spec.field === 'headline' || spec.field === 'reel_hook') values[spec.key] = `${variation}${request.title}`
      else if (spec.field === 'slide_points')
        values[spec.key] = [
          `${variation}${subject}`,
          request.offer && `${p.offer}: ${request.offer}`,
          request.price,
          `${context.business.name} ${p.at} ${context.business.location ?? context.business.name}`,
          `[mock ${tone}]`,
        ].filter(Boolean)
      else values[spec.key] = body
    }
    return values
  }
}
