import 'server-only'

/**
 * How a new shop is set up. The LITE_MODE server setting (Phase 10, turned on in production 2026-12-12 with the
 * owner's yes) now only chooses the sign-up: "on" (or 1/true) = one question per screen (/profile), else the older
 * wizard (/onboarding). Since feature cleanup stage 3 (owner's choice 2026-12-17) there is one app for every owner,
 * so the setting no longer picks a Lite or Pro app.
 */
export function profileJourneyEnabled(): boolean {
  return ['on', '1', 'true'].includes(process.env.LITE_MODE?.trim().toLowerCase() ?? '')
}
