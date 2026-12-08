import { describe, expect, it } from 'vitest'
import { PROFILE_STEPS, REQUIRED_PROFILE_STEPS } from '@/lib/config/profile-steps'
import { profileProgress, type ProfileBusiness } from '@/lib/profile/progress'

const empty: ProfileBusiness = {
  business_name: 'Shree Ganesh Kirana',
  business_category: 'grocery',
  phone: null,
  village: null,
  district: null,
  state: null,
  content_language: null,
  onboarding_completed_at: null,
  logo_asset_id: null,
  description: null,
  opening_hours: null,
  opening_hours_weekly: null,
}

describe('business profile progress (Lite, one question per screen)', () => {
  it('follows the owner\'s order, with the first five required', () => {
    expect(PROFILE_STEPS).toEqual(['name', 'category', 'contact', 'address', 'language', 'photo', 'description', 'offerings', 'hours'])
    expect(REQUIRED_PROFILE_STEPS).toEqual(['name', 'category', 'contact', 'address', 'language'])
  })

  it('no business yet: nothing done, start with the name', () => {
    const p = profileProgress({ business: null, offeringsCount: 0 })
    expect(p).toMatchObject({ done: 0, total: 9, requiredDone: false, complete: false, next: 'name' })
  })

  it('a new shop continues at the phone number', () => {
    expect(profileProgress({ business: empty, offeringsCount: 0 })).toMatchObject({ done: 2, next: 'contact', requiredDone: false })
  })

  it('a required step comes before a skipped optional one', () => {
    const b = { ...empty, phone: '9876543210', description: 'Fresh groceries', village: 'Shirur', district: 'Pune' }
    expect(profileProgress({ business: b, offeringsCount: 0 }).next).toBe('address')
  })

  it('after the required steps, the first optional step left is next; blanks do not count', () => {
    const b = { ...empty, phone: '9876543210', village: 'Shirur', district: 'Pune', state: 'Maharashtra', content_language: 'mr', description: '   ' }
    const p = profileProgress({ business: b, offeringsCount: 0 })
    expect(p).toMatchObject({ done: 5, requiredDone: true, next: 'photo' })
    expect(p.steps.find((s) => s.id === 'description')?.done).toBe(false)
  })

  it('older owners chose their language at sign-up; old free-text hours count', () => {
    const b = {
      ...empty,
      phone: '9876543210',
      village: 'Shirur',
      district: 'Pune',
      state: 'Maharashtra',
      onboarding_completed_at: '2026-11-20T10:00:00Z',
      logo_asset_id: 'a',
      description: 'Fresh groceries',
      opening_hours: 'Mon–Sat 8–9',
    }
    expect(profileProgress({ business: b, offeringsCount: 3 })).toMatchObject({ done: 9, complete: true, next: null })
  })
})
