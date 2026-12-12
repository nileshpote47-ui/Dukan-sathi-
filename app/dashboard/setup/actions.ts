'use server'

import { revalidatePath } from 'next/cache'
import { getProfile, requireUser } from '@/lib/auth/dal'
import { AI_ERROR_MESSAGES } from '@/lib/ai/error-messages'
import { isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { SETUP_QUESTION_LIMITS, SETUP_STEPS, type SetupQuestionTopic } from '@/lib/config/setup'
import { getSetupState } from '@/lib/data/setup'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { SETUP_GUIDES, guideKey } from '@/lib/setup/guides'
import { allowRequest } from '@/lib/security/rate-limit'
import {
  beginSetupQuestion,
  chooseManualSetup,
  finishSetup,
  markGoogleSubmitted,
  releaseSetupQuestion,
  saveGoogleMapsLink,
  saveReviewLink,
  setStepLater,
} from '@/lib/services/setup'
import { approveWebsite, isSlugFree, publishWebsite, saveWebsiteDraft } from '@/lib/services/website'
import { formatLocation } from '@/lib/utils/business'
import { validationFailure, type ActionResult } from '@/lib/validation/result'
import {
  googleMapsLinkSchema,
  laterSchema,
  reviewLinkSchema,
  setupQuestionSchema,
  siteSlugSchema,
  websiteDraftSchema,
} from '@/lib/validation/setup'
import { answerSetupQuestion } from '@/services/ai/service'
import { AIError } from '@/services/ai/types'

/*
 * The setup journey (Phase 10, Stage D). Every action re-checks the session, validates on the server and writes only
 * the signed-in owner's own shop (never an id from the browser). Statuses are recomputed from saved state.
 */

const refresh = () => revalidatePath('/dashboard', 'layout')

async function done(result: { ok: true } | { ok: false; error: MessageKey }): Promise<ActionResult> {
  if (result.ok) refresh()
  return result
}

/** "मॅन्युअल सेटअप — मी स्वतः करतो". */
export async function chooseManualAction(): Promise<ActionResult> {
  await requireUser()
  return done(await chooseManualSetup())
}

/** "नंतर करतो" on a step, or take it back. */
export async function setLaterAction(input: unknown): Promise<ActionResult> {
  const parsed = laterSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  await requireUser()
  return done(await setStepLater(parsed.data.step, parsed.data.later))
}

/** "मी Google ला पाठवलं" (or take it back): shows "Google तपासत आहे" until the Maps link is given. */
export async function googleSubmittedAction(submitted: unknown): Promise<ActionResult> {
  if (typeof submitted !== 'boolean') return { ok: false, error: 'errors.validation' }
  await requireUser()
  return done(await markGoogleSubmitted(submitted))
}

/** The shop's Google Maps link: Google profile is Done once a real Google Maps link is saved. */
export async function saveGoogleLinkAction(input: unknown): Promise<ActionResult> {
  const parsed = googleMapsLinkSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  await requireUser()
  return done(await saveGoogleMapsLink(parsed.data.link))
}

/** The Google review link the Review QR is made from. */
export async function saveReviewLinkAction(input: unknown): Promise<ActionResult> {
  const parsed = reviewLinkSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  await requireUser()
  return done(await saveReviewLink(parsed.data.link))
}

/** "सगळं तयार!" → Pro. Only when every required step is really Done (checked again on the server). */
export async function finishSetupAction(): Promise<ActionResult<{ freeMonthEndsAt: string | null }>> {
  await requireUser()
  const result = await finishSetup()
  if (!result.ok) return result
  refresh()
  return { ok: true, data: result.data }
}

/** Is this website address free? (Only a hint while typing; saving checks again.) */
export async function checkSlugAction(slug: unknown): Promise<ActionResult<{ free: boolean }>> {
  const parsed = siteSlugSchema.safeParse(slug)
  if (!parsed.success) return validationFailure(parsed.error)
  await requireUser()
  if (!(await allowRequest('site_slug_check'))) return { ok: false, error: 'errors.rateLimited' }
  const state = await getSetupState()
  const own = state?.website?.slug === parsed.data
  return { ok: true, data: { free: own || (await isSlugFree(parsed.data)) } }
}

/** Saves the website address and look (a draft; nothing is public). */
export async function saveWebsiteDraftAction(input: unknown): Promise<ActionResult> {
  const parsed = websiteDraftSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  await requireUser()
  return done(await saveWebsiteDraft(parsed.data.slug, parsed.data.template))
}

/** "हे बरोबर आहे" on the preview: freezes what the public page will show (the approved snapshot). */
export async function approveWebsiteAction(): Promise<ActionResult> {
  await requireUser()
  const profile = await getProfile()
  return done(await approveWebsite(profile?.preferred_language ?? null))
}

/** Puts the approved website online (Automatic setup only; Stage E). */
export async function publishWebsiteAction(): Promise<ActionResult> {
  await requireUser()
  return done(await publishWebsite())
}

const STATUS_WORDS: Record<string, string> = {
  NOT_STARTED: 'not started',
  IN_PROGRESS: 'in progress',
  YOUR_TURN: 'waiting for the owner',
  BEING_CHECKED: 'being checked by Google',
  DONE: 'done',
  LATER: 'the owner chose "later"',
  NEEDS_ATTENTION: 'needs attention',
}

/**
 * "मला समजलं नाही, विचारा" (owner's request 2026-12-08): a short, simple answer about one step, from its written guide
 * and the shop's real details. Explicit tap only; 10 per shop per day and 3 per minute (setup_question_begin);
 * a failed answer is given back. Not counted against the plan's AI credits.
 */
export async function askSetupQuestionAction(input: unknown): Promise<ActionResult<{ answer: string; remaining: number }>> {
  const parsed = setupQuestionSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  await requireUser()
  const [state, profile] = await Promise.all([getSetupState(), getProfile()])
  if (!state) return { ok: false, error: 'errors.saveFailed' }

  const topic: SetupQuestionTopic = parsed.data.topic
  const ticket = await beginSetupQuestion(topic, SETUP_QUESTION_LIMITS)
  if (!ticket.ok) return { ok: false, error: ticket.error }

  const language: LanguageCode = profile?.preferred_language && isLanguageCode(profile.preferred_language) ? profile.preferred_language : 'en'
  const t = getTranslator(language)
  const guide =
    topic === 'GENERAL'
      ? SETUP_STEPS.map((step) => `${t(`setup.step.${step}.title`)}: ${t(`setup.step.${step}.body`)}`)
      : SETUP_GUIDES[topic].map((_, i) => t(guideKey(topic, i + 1)))
  const progress = state.summary.steps.map((s) => `${s.step.replace(/_/g, ' ').toLowerCase()}: ${STATUS_WORDS[s.status]}${s.required ? '' : ' (optional)'}`)

  try {
    const result = await answerSetupQuestion({
      topic,
      question: parsed.data.question,
      guide,
      shop: { name: state.business.business_name, category: state.business.business_category, location: formatLocation(state.business) || undefined },
      progress,
      language,
    })
    return { ok: true, data: { answer: result.answer, remaining: ticket.remaining } }
  } catch (error) {
    await releaseSetupQuestion(ticket.id)
    const code = error instanceof AIError ? error.code : 'unknown'
    log.error('[setup] question failed', code)
    return { ok: false, error: AI_ERROR_MESSAGES[code] }
  }
}
