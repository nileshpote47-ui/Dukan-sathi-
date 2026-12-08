import { PROFILE_STEPS, isRequiredProfileStep, type ProfileStep } from '@/lib/config/profile-steps'
import type { Tables } from '@/types/database'

/*
 * How far the owner's business profile is (Phase 10, Stage C). Pure: computed from saved data only,
 * so every number shown is real. Used by the Lite home ("आता हे करूया"), My Dukaan and the journey.
 */

export type ProfileBusiness = Pick<
  Tables<'businesses'>,
  | 'business_name'
  | 'business_category'
  | 'phone'
  | 'village'
  | 'district'
  | 'state'
  | 'content_language'
  | 'onboarding_completed_at'
  | 'logo_asset_id'
  | 'description'
  | 'opening_hours'
  | 'opening_hours_weekly'
>

export interface ProfileFacts {
  business: ProfileBusiness | null
  offeringsCount: number
}

export interface ProfileStepState {
  id: ProfileStep
  done: boolean
  required: boolean
}

export interface ProfileProgress {
  steps: ProfileStepState[]
  done: number
  total: number
  /** Every required question answered (name, category, phone, address, language). */
  requiredDone: boolean
  /** All nine answered. */
  complete: boolean
  /** First required step still open, else the first optional one, else null. */
  next: ProfileStep | null
}

const filled = (value: string | null | undefined) => Boolean(value && value.trim())

function stepDone(step: ProfileStep, { business: b, offeringsCount }: ProfileFacts): boolean {
  if (!b) return false
  switch (step) {
    case 'name':
      return filled(b.business_name)
    case 'category':
      return filled(b.business_category)
    case 'contact':
      return filled(b.phone)
    case 'address':
      return filled(b.village) && filled(b.district) && filled(b.state)
    case 'language':
      // Owners who finished the older sign-up chose their language there.
      return filled(b.content_language) || Boolean(b.onboarding_completed_at)
    case 'photo':
      return Boolean(b.logo_asset_id)
    case 'description':
      return filled(b.description)
    case 'offerings':
      return offeringsCount > 0
    case 'hours':
      return b.opening_hours_weekly != null || filled(b.opening_hours)
  }
}

export function profileProgress(facts: ProfileFacts): ProfileProgress {
  const steps = PROFILE_STEPS.map((id) => ({ id, done: stepDone(id, facts), required: isRequiredProfileStep(id) }))
  const open = steps.filter((s) => !s.done)
  const next = open.find((s) => s.required) ?? open[0] ?? null
  return {
    steps,
    done: steps.length - open.length,
    total: steps.length,
    requiredDone: steps.every((s) => !s.required || s.done),
    complete: open.length === 0,
    next: next?.id ?? null,
  }
}
