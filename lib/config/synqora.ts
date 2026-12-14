/*
 * "Synqora अभ्यास" — the market study of the owner's business by Synqora (competitor features stage 19; owner's
 * choice 2026-12-14: "Synqora अभ्यास — DukaanSathi बाजू"; plan in docs/SYNQORA_INTEGRATION_PLAN.md, option A).
 * What is sent, how often and how long things may take, in one place. No browser code may need more than this file.
 */

/** Where the study lives in the app (Lite and Pro). */
export const STUDY_PATH = '/dashboard/study'

/**
 * How often (mirrors synqora_study_begin() in supabase/migrations/20261214143034_synqora_studies.sql, which enforces
 * it; tests/unit/competitor-stage-19.test.ts keeps both the same): one study per shop per India-time calendar month
 * (a failed or lost one is not counted, a removed one is), and a request Synqora has not answered in 2 hours is given
 * up.
 */
export const SYNQORA_STUDY_LIMITS = { perMonth: 1, pendingHours: 2 } as const

/** A signed request or callback older (or newer) than this is refused. */
export const SYNQORA_SIGNATURE_MAX_AGE_SECONDS = 300
/** How long DukaanSathi waits for Synqora to accept a request (Synqora works on it afterwards). */
export const SYNQORA_TIMEOUT_MS = 10_000
/** The largest study callback accepted (the database also allows at most 200 000 bytes). */
export const SYNQORA_CALLBACK_MAX_BYTES = 200_000

/** How the shop sells (the owner chooses on the consent screen; Synqora's BusinessIntake.salesMode). */
export const SALES_MODES = ['offline', 'online', 'both'] as const
export type SalesMode = (typeof SALES_MODES)[number]

/** The study's languages: the app's own (Synqora's BusinessIntake.language). */
export const STUDY_LANGUAGES = ['mr', 'hi', 'en'] as const
export type StudyLanguage = (typeof STUDY_LANGUAGES)[number]

export const SYNQORA_PROVIDER_IDS = ['http', 'mock'] as const
export type SynqoraProviderId = (typeof SYNQORA_PROVIDER_IDS)[number]

/** Limits on what is sent: the owner's own words, cut to these lengths (nothing else is added). */
export const STUDY_INTAKE_LIMITS = {
  businessName: 120,
  description: 1000,
  place: 120,
  products: 30,
  product: 80,
  customers: 300,
} as const

/** Limits on what is kept from Synqora's answer (longer text and lists are cut; nothing is added). */
export const STUDY_LIMITS = {
  text: 2000,
  shortText: 300,
  listItems: 12,
  competitors: 15,
  sources: 20,
  url: 500,
} as const

/** The callback's headers (the same on the request DukaanSathi sends). */
export const SYNQORA_HEADERS = { timestamp: 'x-synqora-timestamp', signature: 'x-synqora-signature' } as const
