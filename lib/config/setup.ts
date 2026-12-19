import type { Tone } from './content'

/**
 * Setup-step statuses (Phase 10, Lite). A status is shown only when it is true: "DONE" needs stored or provider proof
 * (e.g. a CONNECTED social account, a published website, a verified domain). Never a fake percentage.
 */
export const SETUP_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'YOUR_TURN', 'BEING_CHECKED', 'DONE', 'LATER', 'NEEDS_ATTENTION'] as const
export type SetupStatus = (typeof SETUP_STATUSES)[number]

/** Colour per status — always shown together with an icon and a word, never colour alone. */
export const SETUP_STATUS_TONES: Record<SetupStatus, Tone> = {
  NOT_STARTED: 'slate',
  IN_PROGRESS: 'sky',
  YOUR_TURN: 'saffron',
  BEING_CHECKED: 'indigo',
  DONE: 'emerald',
  LATER: 'slate',
  NEEDS_ATTENTION: 'rose',
}

export function isSetupStatus(value: unknown): value is SetupStatus {
  return typeof value === 'string' && (SETUP_STATUSES as readonly string[]).includes(value)
}

/*
 * The setup journey (Phase 10, Stage D; master prompt 7 C–E, 9–11). Mirrors the business_setup / setup_questions
 * checks (tests/unit/config-sync.test.ts). Statuses are computed in lib/setup/status.ts.
 */

/**
 * The steps, in the order the owner sees them. WHATSAPP (competitor features stage 26, owner's report feature 1) is
 * optional on both paths: it never holds back "setup complete".
 */
export const SETUP_STEPS = ['WEBSITE', 'GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR', 'WHATSAPP'] as const
export type SetupStep = (typeof SETUP_STEPS)[number]
export const isSetupStep = (value: unknown): value is SetupStep => (SETUP_STEPS as readonly unknown[]).includes(value)

/** Who does the work: the owner (Manual, free) or DukaanSathi (Automatic, paid once: the Automatic setup fee, Stage E). */
export const SETUP_PATHS = ['MANUAL', 'AUTOMATIC'] as const
export type SetupPath = (typeof SETUP_PATHS)[number]
export const isSetupPath = (value: unknown): value is SetupPath => (SETUP_PATHS as readonly unknown[]).includes(value)

/** Required steps per path (owner's decision 15): the website is optional on the Manual path; WhatsApp on both. */
export const REQUIRED_STEPS: Record<SetupPath, readonly SetupStep[]> = {
  AUTOMATIC: ['WEBSITE', 'GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR'],
  MANUAL: ['GOOGLE_PROFILE', 'FACEBOOK', 'INSTAGRAM', 'REVIEW_QR'],
}

/** URL part of each step page: /dashboard/setup/<slug>. */
export const SETUP_STEP_SLUGS: Record<SetupStep, string> = {
  WEBSITE: 'website',
  GOOGLE_PROFILE: 'google',
  FACEBOOK: 'facebook',
  INSTAGRAM: 'instagram',
  REVIEW_QR: 'review-qr',
  WHATSAPP: 'whatsapp',
}

export function stepFromSlug(slug: string): SetupStep | null {
  return SETUP_STEPS.find((step) => SETUP_STEP_SLUGS[step] === slug) ?? null
}

export const setupStepPath = (step: SetupStep) => `/dashboard/setup/${SETUP_STEP_SLUGS[step]}`

/** Where a Facebook / Instagram connection started from the journey returns to. */
export function setupReturnPath(channel: string | null): string {
  if (channel === 'FACEBOOK') return setupStepPath('FACEBOOK')
  if (channel === 'INSTAGRAM') return setupStepPath('INSTAGRAM')
  return '/dashboard/setup'
}

/** The AI answer behind "मला समजलं नाही, विचारा" (owner's decision 7): per shop, IST day and minute. */
export const SETUP_QUESTION_TOPICS = [...SETUP_STEPS, 'GENERAL'] as const
export type SetupQuestionTopic = (typeof SETUP_QUESTION_TOPICS)[number]
export const isSetupQuestionTopic = (value: unknown): value is SetupQuestionTopic => (SETUP_QUESTION_TOPICS as readonly unknown[]).includes(value)
export const SETUP_QUESTION_LIMITS = { perDay: 10, perMinute: 3 } as const
/** Longest question the owner can type (a short sentence or two). */
export const SETUP_QUESTION_MAX_CHARS = 300

/** The written guides were checked against the official help pages on this date (re-check before each release). */
export const SETUP_GUIDES_CHECKED_ON = '2026-12-11'
/** Guides checked on another day (the WhatsApp Business step, competitor features stage 26). */
export const SETUP_GUIDE_CHECKED_ON: Partial<Record<SetupStep, string>> = { WHATSAPP: '2026-12-15' }
export const guideCheckedOn = (step: SetupStep) => SETUP_GUIDE_CHECKED_ON[step] ?? SETUP_GUIDES_CHECKED_ON

/**
 * Links the owner gives us. Google Maps link of the shop (Google profile = Done) and the review link (Review QR =
 * Done). Only Google's own hosts; checked on the server (lib/validation/setup.ts).
 */
export const GOOGLE_MAPS_LINK_HOSTS: Record<string, string | null> = {
  'maps.app.goo.gl': null,
  'goo.gl': '/maps',
  'maps.google.com': null,
  'maps.google.co.in': null,
  'google.com': '/maps',
  'www.google.com': '/maps',
  'google.co.in': '/maps',
  'www.google.co.in': '/maps',
  'g.page': null,
  'g.co': '/kgs/',
  'share.google': null,
}

export const GOOGLE_REVIEW_LINK_HOSTS: Record<string, string | null> = {
  'g.page': '/r/',
  'search.google.com': '/local/writereview',
  'maps.app.goo.gl': null,
  'google.com': '/maps',
  'www.google.com': '/maps',
  'google.co.in': '/maps',
  'www.google.co.in': '/maps',
  'g.co': '/kgs/',
  'share.google': null,
}
