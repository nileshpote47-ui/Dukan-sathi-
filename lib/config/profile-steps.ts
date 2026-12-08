/**
 * The Lite business profile, one question per screen (Phase 10, Stage C; master prompt 7B).
 * Order is the owner's: name → category → phone/WhatsApp → address → language → logo or shop photo →
 * description → products/services → opening hours, then a preview. The first five are required.
 */
export const PROFILE_STEPS = ['name', 'category', 'contact', 'address', 'language', 'photo', 'description', 'offerings', 'hours'] as const
export type ProfileStep = (typeof PROFILE_STEPS)[number]

export const REQUIRED_PROFILE_STEPS: readonly ProfileStep[] = ['name', 'category', 'contact', 'address', 'language']

/** The last screen: "this is how your digital identity will look". */
export const PROFILE_PREVIEW = 'preview' as const

export function isProfileStep(value: unknown): value is ProfileStep {
  return typeof value === 'string' && (PROFILE_STEPS as readonly string[]).includes(value)
}

export const isRequiredProfileStep = (step: ProfileStep) => REQUIRED_PROFILE_STEPS.includes(step)
