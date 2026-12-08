import type { AppMode } from '@/lib/config/modes'

/*
 * Lite or Pro (Phase 10, Stage C; owner's decisions 1–4, 15, 16). Pure, so the rule is unit-tested.
 * - LITE_MODE off: today's app for everyone (Pro, no switch).
 * - The Lite | Pro switch is offered once the setup is complete, or straight away to owners who already
 *   had posts or a paid plan when Lite started (pro_switch_granted_at), or who have a paid plan now.
 * - Without the switch the owner is in Lite. With it, their last choice wins (Pro by default).
 */

export interface ModeInputs {
  liteEnabled: boolean
  /** profiles.pro_switch_granted_at is set (written only by the database). */
  switchGranted: boolean
  /** An entitling subscription on a plan other than Free. */
  paidPlan: boolean
  /** The owner's rule (decision 15): profile complete AND every required setup step Done. */
  setupComplete: boolean
  /** profiles.preferred_mode: only a preference. */
  preferred: AppMode | null
}

export interface ModeResult {
  mode: AppMode
  switchAvailable: boolean
}

export function resolveMode(input: ModeInputs): ModeResult {
  if (!input.liteEnabled) return { mode: 'PRO', switchAvailable: false }
  const switchAvailable = input.switchGranted || input.paidPlan || input.setupComplete
  return { mode: switchAvailable ? (input.preferred ?? 'PRO') : 'LITE', switchAvailable }
}

/** LITE_MODE server switch: "on" (or 1/true) turns Lite on. Unset in production until Stage D (owner's choice). */
export function isLiteModeOn(value: string | undefined): boolean {
  return ['on', '1', 'true'].includes(value?.trim().toLowerCase() ?? '')
}
