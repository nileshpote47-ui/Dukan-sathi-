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
