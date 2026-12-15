import { PROFILE_PREVIEW, PROFILE_STEPS, isRequiredProfileStep, type ProfileStep } from '@/lib/config/profile-steps'
import { STUDY_PATH } from '@/lib/config/synqora'

/*
 * Where each screen of the Lite profile journey leads (Phase 10, Stage C). Pure, so it is unit-tested.
 * `returnTo` is set when the owner came to change one answer (from the preview or from My Dukaan): Back and
 * Next then go straight back there, and there is no "नंतर करतो".
 */

export const PROFILE_RETURN_TARGETS = ['preview', 'shop', 'rates', 'card', 'join', 'study', 'list', 'stand', 'whatsapp'] as const
export type ProfileReturnTo = (typeof PROFILE_RETURN_TARGETS)[number]

export const parseReturnTo = (value: unknown): ProfileReturnTo | null =>
  typeof value === 'string' && (PROFILE_RETURN_TARGETS as readonly string[]).includes(value) ? (value as ProfileReturnTo) : null

/** Where Back/Next go after changing one answer: the preview, My Dukaan, or a ready picture (competitor stages 2 and 4). */
const RETURN_HREFS: Record<ProfileReturnTo, string> = {
  preview: `/profile/${PROFILE_PREVIEW}`,
  shop: '/dashboard/my-dukaan',
  rates: '/dashboard/ready/rate-card',
  card: '/dashboard/ready/visiting-card',
  join: '/dashboard/ready/join',
  // Competitor features stage 19: the Synqora study needs a description and a pincode.
  study: STUDY_PATH,
  // Competitor features stage 20: the WhatsApp list of products and services.
  list: '/dashboard/ready/list',
  // Competitor features stage 24: the QR stand needs the shop's WhatsApp number for the join QR.
  stand: '/dashboard/ready/stand',
  // Competitor features stage 26: the WhatsApp Business setup step is done once the number is saved.
  whatsapp: '/dashboard/setup/whatsapp',
}

export const returnHref = (to: ProfileReturnTo) => RETURN_HREFS[to]

export const stepHref = (step: ProfileStep | typeof PROFILE_PREVIEW, returnTo?: ProfileReturnTo | null) =>
  `/profile/${step}${returnTo ? `?back=${returnTo}` : ''}`

export interface StepLinks {
  /** 1-based position, for "पायरी 4 / 9". */
  number: number
  total: number
  backHref: string | null
  nextHref: string
  /** "नंतर करतो": only on optional steps, and not while changing one answer. */
  laterHref: string | null
}

export function stepLinks(step: ProfileStep, returnTo: ProfileReturnTo | null): StepLinks {
  const index = PROFILE_STEPS.indexOf(step)
  const next = PROFILE_STEPS[index + 1] ?? PROFILE_PREVIEW
  const previous = index > 0 ? PROFILE_STEPS[index - 1] : null
  if (returnTo) {
    const back = returnHref(returnTo)
    return { number: index + 1, total: PROFILE_STEPS.length, backHref: back, nextHref: back, laterHref: null }
  }
  return {
    number: index + 1,
    total: PROFILE_STEPS.length,
    backHref: previous ? stepHref(previous) : null,
    nextHref: stepHref(next),
    laterHref: isRequiredProfileStep(step) ? null : stepHref(next),
  }
}
