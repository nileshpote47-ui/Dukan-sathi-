/**
 * Lite and Pro modes (Phase 10, Stage C). Mirrors the `profiles.preferred_mode` check
 * (tests/unit/config-sync.test.ts). Which mode an owner gets is decided on the server (lib/modes/mode.ts).
 */
export const APP_MODES = ['LITE', 'PRO'] as const
export type AppMode = (typeof APP_MODES)[number]

export function isAppMode(value: unknown): value is AppMode {
  return typeof value === 'string' && (APP_MODES as readonly string[]).includes(value)
}
