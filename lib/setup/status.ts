import {
  REQUIRED_STEPS,
  SETUP_STEPS,
  isSetupPath,
  isSetupStep,
  type SetupPath,
  type SetupStatus,
  type SetupStep,
} from '@/lib/config/setup'
import { isWebsiteClosed } from '@/lib/billing/products'
import { isGoogleMapsLink, isGoogleReviewLink } from '@/lib/validation/setup'

/*
 * True statuses of the setup steps (Phase 10, Stage D; master prompt 11, owner's decisions 15 and 2026-12-11).
 * Pure: computed only from saved state, so nothing is shown as done without proof.
 * - Website: Done = PUBLISHED inside its paid year; CLOSED, or a paid year that ended (Stage E), = needs attention.
 *   On the Manual path it is optional.
 * - Google profile: Done = the shop's real Google Maps link is saved; "Google तपासत आहे" after the owner says
 *   it was sent for Google's check.
 * - Facebook / Instagram: Done = a CONNECTED account of that channel; expired, revoked or failing = needs attention.
 * - Review QR: Done = a Google review link is saved (the QR is made from it).
 * - WhatsApp Business (competitor features stage 26, optional on both paths): Done = the shop's WhatsApp number is
 *   saved (at least 10 digits, as the profile allows), the number customers reach from the website's order
 *   button, the join QR and the lists.
 * "Later" and "being checked" never count as done.
 * While the Meta app is not Live (owner's decision 2026-12-11) only Meta's testers can connect, so Facebook and
 * Instagram are not required: they say "Facebook ची मंजुरी बाकी" (never Done without a connected account) and do
 * not hold back "setup complete". Once the app is Live they are required again.
 */

export interface SetupFacts {
  /** Every required profile question answered (lib/profile/progress.ts). */
  profileDone: boolean
  setup: {
    setup_path: string | null
    later_steps: string[] | null
    google_submitted_at: string | null
    google_review_url: string | null
    completed_at: string | null
  } | null
  /** paid_until: the end of the paid website year (Stage E); after it the website counts as closed. */
  website: { status: string; approved_at: string | null; paid_until?: string | null } | null
  googleMapsUrl: string | null
  /** businesses.whatsapp_number (competitor features stage 26). */
  whatsappNumber?: string | null
  accounts: { channel: string; status: string }[]
  /** The Meta app is Live (isMetaAppLive()); unset = Live, i.e. Facebook and Instagram are required. */
  metaLive?: boolean
}

/** What the card says beyond the plain status word (a more exact message key suffix). */
export type StepDetail =
  | 'optional'
  | 'approved'
  | 'draft'
  | 'closed'
  | 'googleChecking'
  | 'reconnect'
  | 'metaPending'
  | null

const META_STEPS: readonly SetupStep[] = ['FACEBOOK', 'INSTAGRAM']

/** A saved WhatsApp number that wa.me links can use (the profile checks the format when it is saved). */
export const hasWhatsAppNumber = (number: string | null | undefined) => (number ?? '').replace(/\D/g, '').length >= 10

export interface StepState {
  step: SetupStep
  status: SetupStatus
  required: boolean
  detail: StepDetail
}

export interface SetupSummary {
  path: SetupPath | null
  steps: StepState[]
  /** The step to show on top under "आता हे करूया" (null when nothing is left to do now). */
  next: StepState | null
  /** Required steps Done / required steps. */
  doneCount: number
  requiredCount: number
  /** The owner's rule (decision 15): profile complete AND every required step Done. */
  complete: boolean
  /** The owner has seen "सगळं तयार!" (business_setup.completed_at). */
  celebrated: boolean
}

function accountStatus(accounts: SetupFacts['accounts'], channel: string): { status: SetupStatus; detail: StepDetail } | null {
  const mine = accounts.filter((a) => a.channel === channel && a.status !== 'DISCONNECTED')
  if (mine.some((a) => a.status === 'CONNECTED')) return { status: 'DONE', detail: null }
  if (mine.length) return { status: 'NEEDS_ATTENTION', detail: 'reconnect' }
  return null
}

function stepState(step: SetupStep, facts: SetupFacts, path: SetupPath | null, now: Date): StepState {
  const metaPending = facts.metaLive === false && META_STEPS.includes(step)
  const required = !metaPending && (path ? REQUIRED_STEPS[path].includes(step) : step !== 'WEBSITE' && step !== 'WHATSAPP')
  const later = (facts.setup?.later_steps ?? []).filter(isSetupStep).includes(step)
  const make = (status: SetupStatus, detail: StepDetail = null): StepState => ({ step, status, required, detail })
  const otherwise = () => (later ? make('LATER') : make('NOT_STARTED'))

  switch (step) {
    case 'WEBSITE': {
      const site = facts.website
      if (site && isWebsiteClosed({ status: site.status, paid_until: site.paid_until ?? null }, now)) return make('NEEDS_ATTENTION', 'closed')
      if (site?.status === 'PUBLISHED') return make('DONE')
      // Manual: optional; going public comes with Automatic setup (owner's decision 2026-12-11).
      if (!required) return make('NOT_STARTED', site?.approved_at ? 'approved' : 'optional')
      if (site) return make('YOUR_TURN', site.approved_at ? 'approved' : 'draft')
      return otherwise()
    }
    case 'GOOGLE_PROFILE':
      if (isGoogleMapsLink(facts.googleMapsUrl)) return make('DONE')
      if (facts.setup?.google_submitted_at) return make('BEING_CHECKED', 'googleChecking')
      return otherwise()
    case 'FACEBOOK':
    case 'INSTAGRAM': {
      const account = accountStatus(facts.accounts, step)
      if (account) return make(account.status, account.detail)
      if (metaPending) return make(later ? 'LATER' : 'NOT_STARTED', 'metaPending')
      return otherwise()
    }
    case 'REVIEW_QR':
      if (isGoogleReviewLink(facts.setup?.google_review_url)) return make('DONE')
      return otherwise()
    case 'WHATSAPP':
      if (hasWhatsAppNumber(facts.whatsappNumber)) return make('DONE')
      return later ? make('LATER') : make('NOT_STARTED', 'optional')
  }
}

/** Statuses the owner can act on now, in the order they are offered as the next step. */
const ACTIONABLE: SetupStatus[] = ['NEEDS_ATTENTION', 'YOUR_TURN', 'IN_PROGRESS', 'NOT_STARTED']

export function summarizeSetup(facts: SetupFacts, now: Date = new Date()): SetupSummary {
  const path = isSetupPath(facts.setup?.setup_path) ? facts.setup.setup_path : null
  const steps = SETUP_STEPS.map((step) => stepState(step, facts, path, now))
  const required = steps.filter((s) => s.required)
  const doneCount = required.filter((s) => s.status === 'DONE').length
  const actionable = (s: StepState) => ACTIONABLE.includes(s.status)
  const next =
    required.find((s) => s.status === 'NEEDS_ATTENTION') ??
    required.find(actionable) ??
    required.find((s) => s.status === 'LATER') ??
    null
  const complete = Boolean(path) && facts.profileDone && doneCount === required.length
  return {
    path,
    steps,
    next: complete ? null : next,
    doneCount,
    requiredCount: required.length,
    complete,
    celebrated: Boolean(facts.setup?.completed_at),
  }
}
