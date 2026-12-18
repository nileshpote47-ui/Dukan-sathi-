/**
 * Lite and Pro modes (Phase 10, Stage C). Mirrors the `profiles.preferred_mode` check
 * (tests/unit/config-sync.test.ts). Since feature cleanup stage 3 (2026-12-17) every owner has one app and the column is
 * no longer read; it stays so the data is kept.
 */
export const APP_MODES = ['LITE', 'PRO'] as const
export type AppMode = (typeof APP_MODES)[number]

export function isAppMode(value: unknown): value is AppMode {
  return typeof value === 'string' && (APP_MODES as readonly string[]).includes(value)
}
