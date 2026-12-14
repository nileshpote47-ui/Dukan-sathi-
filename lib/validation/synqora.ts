import { z } from 'zod'
import { SALES_MODES, STUDY_LIMITS } from '@/lib/config/synqora'
import { msg } from './messages'

/*
 * "Synqora अभ्यास" (competitor features stage 19).
 *
 * startStudySchema: the consent screen. Only how the shop sells and the owner's consent tick come from the browser;
 * everything sent to Synqora is read on the server from the owner's own saved profile.
 *
 * Callback schemas: Synqora's signed answer (docs/SYNQORA_STUDY_API.md), the same shape as Synqora's MarketStudy.
 * Long text and lists are cut to STUDY_LIMITS (nothing is added or rewritten); unknown fields are dropped.
 */

export const startStudySchema = z.object({
  salesMode: z.enum(SALES_MODES),
  consent: z.literal(true, { error: msg('study.consent.required') }),
})
export type StartStudyValues = z.infer<typeof startStudySchema>

export const forgetStudySchema = z.object({ id: z.uuid() })

const text = (max: number = STUDY_LIMITS.text) =>
  z.string().transform((value) => value.replace(/\u0000/g, '').trim().slice(0, max))
const short = () => text(STUDY_LIMITS.shortText)
const list = <T extends z.ZodType>(item: T, max: number = STUDY_LIMITS.listItems) =>
  z.array(item).transform((items) => items.slice(0, max))
const level = z.enum(['low', 'medium', 'high', 'unknown'])
const impact = z.enum(['high', 'medium', 'low'])

export const marketStudySchema = z.object({
  basis: z.enum(['researched', 'estimated']),
  localAreaOverview: text(),
  competitors: list(
    z.object({
      name: short(),
      kind: z.enum(['local_shop', 'online_seller', 'chain_or_brand', 'marketplace', 'informal']),
      location: short(),
      strengths: list(short(), 6),
      weaknesses: list(short(), 6),
      source: text(STUDY_LIMITS.url),
    }),
    STUDY_LIMITS.competitors,
  ),
  demandSignals: list(z.object({ signal: short(), level, evidence: text(), source: text(STUDY_LIMITS.url) })),
  searchInterest: list(z.object({ keyword: short(), language: z.enum(['en', 'mr', 'hi']), interest: level, note: short() })),
  onlineDemand: text(),
  seasonality: list(short()),
  customerNeeds: list(short()),
  gaps: list(z.object({ gap: short(), impact, howToFill: text() })),
  opportunities: list(z.object({ title: short(), description: text(), expectedImpact: impact, effort: impact })),
  risks: list(short()),
  sources: list(text(STUDY_LIMITS.url), STUDY_LIMITS.sources),
})
export type MarketStudy = z.infer<typeof marketStudySchema>

/** The callback's envelope; the study itself is checked separately (a bad study marks the request failed). */
export const studyCallbackSchema = z.object({
  requestId: z.uuid(),
  status: z.enum(['ready', 'failed']),
  study: z.unknown().optional(),
})

/** A study as stored, read back for the page (an unreadable one is shown as failed). */
export const parseStoredStudy = (value: unknown): MarketStudy | null => {
  const parsed = marketStudySchema.safeParse(value)
  return parsed.success ? parsed.data : null
}
