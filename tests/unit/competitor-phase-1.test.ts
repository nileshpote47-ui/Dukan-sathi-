import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { canStartTrial, displayState, isEntitling, trialDaysLeft, type SubscriptionLike } from '@/lib/billing/state'
import { GOOGLE_HAND_CHECKS, GOOGLE_HEALTH_CHECKS, GOOGLE_HEALTH_POINTS } from '@/lib/config/google-health'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { STATUS_HEIGHT, STATUS_SAFE_BOTTOM, STATUS_SAFE_TOP, STATUS_WIDTH, containRect, coverRect, statusFileName, statusLayout } from '@/lib/media/status-image'
import { bandFor, googleProfileHealth, type GoogleHealthBusiness } from '@/lib/setup/google-health'
import { googleHealthFixHref } from '@/components/setup/google-health-card'

/* Competitor feature list, stage 1: WhatsApp Status, 7-day free trial, Google profile score. */

describe('WhatsApp Status picture', () => {
  it('shows a square poster whole, between WhatsApp’s top and bottom bars, on a 9:16 status', () => {
    const { picture, background } = statusLayout(1080, 1080)
    expect(picture.width).toBe(STATUS_WIDTH)
    expect(picture.height).toBe(1080)
    expect(picture.y).toBeGreaterThanOrEqual(STATUS_SAFE_TOP)
    expect(picture.y + picture.height).toBeLessThanOrEqual(STATUS_HEIGHT - STATUS_SAFE_BOTTOM)
    // The blurred copy fills the whole status.
    expect(background.width).toBeGreaterThanOrEqual(STATUS_WIDTH)
    expect(background.height).toBeGreaterThanOrEqual(STATUS_HEIGHT)
  })

  it('never crops a wide or 4:5 picture', () => {
    for (const [w, h] of [[1600, 900], [1080, 1350], [800, 1000]]) {
      const { picture } = statusLayout(w, h)
      expect(picture.width / picture.height).toBeCloseTo(w / h, 2)
      expect(picture.x).toBeGreaterThanOrEqual(0)
      expect(picture.x + picture.width).toBeLessThanOrEqual(STATUS_WIDTH)
    }
  })

  it('lets a picture that is already 9:16 fill the screen', () => {
    expect(statusLayout(720, 1280).picture).toEqual({ x: 0, y: 0, width: STATUS_WIDTH, height: STATUS_HEIGHT })
  })

  it('cover and contain keep the shape and stay centred', () => {
    expect(coverRect(100, 100, { width: 200, height: 400 })).toEqual({ x: -100, y: 0, width: 400, height: 400 })
    expect(containRect(100, 50, { x: 0, y: 100, width: 200, height: 200 })).toEqual({ x: 0, y: 150, width: 200, height: 100 })
    expect(containRect(0, 0, { x: 1, y: 2, width: 3, height: 4 })).toEqual({ x: 1, y: 2, width: 3, height: 4 })
  })

  it('names the file safely and keeps Marathi letters', () => {
    expect(statusFileName('दिवाळी ऑफर 20%!', 'jpg')).toBe('दिवाळी-ऑफर-20-status.jpg')
    expect(statusFileName('///', 'mp4')).toBe('status-status.mp4')
  })
})

const DAY = 24 * 60 * 60 * 1000
const sub = (over: Partial<SubscriptionLike>): SubscriptionLike => ({
  status: 'ACTIVE',
  provider: 'trial',
  current_period_start: new Date(Date.now() - 2 * DAY).toISOString(),
  current_period_end: new Date(Date.now() + 5 * DAY).toISOString(),
  cancel_at_period_end: false,
  created_at: new Date(Date.now() - 2 * DAY).toISOString(),
  ...over,
})

describe('free trial (mirrors billing_start_trial and billing_entitling_subscription)', () => {
  it('a trial ends at its exact end, without the extra day paid plans get', () => {
    const justEnded = new Date(Date.now() - 60_000).toISOString()
    expect(isEntitling(sub({}))).toBe(true)
    expect(isEntitling(sub({ current_period_end: justEnded }))).toBe(false)
    expect(isEntitling(sub({ provider: 'razorpay', current_period_end: justEnded }))).toBe(true)
  })

  it('shows trial and trial-ended states', () => {
    expect(displayState(sub({}), sub({}))).toBe('trial')
    const ended = sub({ current_period_end: new Date(Date.now() - DAY).toISOString() })
    expect(displayState(null, ended)).toBe('trial_ended')
  })

  it('offers the trial only to shops that never had a trial or a paid plan', () => {
    expect(canStartTrial([])).toBe(true)
    expect(canStartTrial([{ provider: 'razorpay', status: 'AUTHENTICATED' }])).toBe(true) // checkout started, never paid
    expect(canStartTrial([{ provider: 'trial', status: 'ACTIVE' }])).toBe(false)
    expect(canStartTrial([{ provider: 'razorpay', status: 'CANCELLED' }])).toBe(false)
    expect(canStartTrial([{ provider: 'complimentary', status: 'ACTIVE' }])).toBe(false)
  })

  it('counts days left up, never below zero', () => {
    const now = Date.now()
    expect(trialDaysLeft(new Date(now + 3 * 60 * 60 * 1000).toISOString(), now)).toBe(1)
    expect(trialDaysLeft(new Date(now + 7 * DAY).toISOString(), now)).toBe(7)
    expect(trialDaysLeft(new Date(now - DAY).toISOString(), now)).toBe(0)
    expect(trialDaysLeft(null, now)).toBe(0)
  })

  it('the trial migration gives Starter and Growth 7 days, Premium none, and no card or provider', () => {
    const sql = readFileSync('supabase/migrations/20261212031302_free_trial.sql', 'utf8')
    expect(sql).toContain("update public.billing_plans set trial_days = 7 where slug in ('starter', 'growth');")
    expect(sql).toContain("'ACTIVE', 'trial', 'trial_' || v_business::text")
    expect(sql).toMatch(/revoke execute on function public\.billing_settle_trial\(uuid, uuid, text, date\) from public, anon, authenticated/)
  })

  it('the trial confirm says plainly that no card is needed and nothing is charged (every language)', () => {
    for (const messages of [en, mr, hi]) {
      expect(messages['billing.trial.confirmBody']).toContain('UPI')
      expect(messages['billing.trial.confirmBody']).toContain('{price}')
    }
  })
})

const shop = (over: Partial<GoogleHealthBusiness> = {}): GoogleHealthBusiness => ({
  business_name: 'श्री गणेश किराणा',
  business_category: 'grocery',
  phone: '9876543210',
  address_line: 'मेन रोड',
  village: 'करमाळा',
  district: 'सोलापूर',
  state: 'Maharashtra',
  pincode: '413203',
  opening_hours: null,
  opening_hours_weekly: { mon: { open: '09:00', close: '21:00' } },
  description: 'किराणा, धान्य, तेल आणि रोजच्या वापराच्या सगळ्या वस्तू एकाच ठिकाणी. करमाळा मेन रोडवर, घरपोच सेवा पण आहे. सकाळी नऊ ते रात्री नऊ.',
  logo_asset_id: 'logo',
  google_business_url: 'https://maps.app.goo.gl/abc123',
  ...over,
})

describe('Google profile score', () => {
  it('points add up to 100 and every check and band has words in every language', () => {
    expect(Object.values(GOOGLE_HEALTH_POINTS).reduce((a, b) => a + b, 0)).toBe(100)
    const keys = [
      ...GOOGLE_HEALTH_CHECKS.map((c) => `googleHealth.check.${c}`),
      ...GOOGLE_HAND_CHECKS.map((c) => `googleHealth.hand.${c}`),
      ...['good', 'fair', 'weak'].map((b) => `googleHealth.band.${b}`),
    ]
    for (const messages of [en, mr, hi]) for (const key of keys) expect(messages).toHaveProperty([key])
  })

  it('a complete shop with both Google links scores 100', () => {
    const health = googleProfileHealth({ business: shop(), reviewUrl: 'https://g.page/r/abc/review' })
    expect(health.score).toBe(100)
    expect(health.band).toBe('good')
    expect(health.next).toBeNull()
  })

  it('counts only what is saved, and points to the biggest open part first', () => {
    const health = googleProfileHealth({ business: shop({ google_business_url: null, pincode: '', description: 'छोटी माहिती' }), reviewUrl: null })
    expect(health.score).toBe(100 - 25 - 15 - 10 - 10)
    expect(health.next).toBe('mapsLink')
    expect(health.items.find((i) => i.check === 'address')?.done).toBe(false)
    expect(health.items.find((i) => i.check === 'description')?.done).toBe(false)
  })

  it('a link that is not Google’s own does not count', () => {
    const health = googleProfileHealth({ business: shop({ google_business_url: 'https://example.com/maps' }), reviewUrl: 'https://evil.test/review' })
    expect(health.items.find((i) => i.check === 'mapsLink')?.done).toBe(false)
    expect(health.items.find((i) => i.check === 'reviewLink')?.done).toBe(false)
  })

  it('old free-text hours still count', () => {
    const health = googleProfileHealth({ business: shop({ opening_hours_weekly: null, opening_hours: '9 ते 9' }), reviewUrl: null })
    expect(health.items.find((i) => i.check === 'hours')?.done).toBe(true)
  })

  it('bands: 80+ good, 50+ fair, else weak', () => {
    expect(bandFor(80)).toBe('good')
    expect(bandFor(79)).toBe('fair')
    expect(bandFor(50)).toBe('fair')
    expect(bandFor(49)).toBe('weak')
  })

  it('fix links go to the setup step, the Lite question or the Pro edit page', () => {
    expect(googleHealthFixHref('mapsLink', false)).toBe('/dashboard/setup/google')
    expect(googleHealthFixHref('address', true)).toBe('/profile/address')
    expect(googleHealthFixHref('address', false)).toBe('/dashboard/business/edit')
    expect(googleHealthFixHref('photo', false)).toBe('/dashboard/my-dukaan#brand-kit')
  })

  it('on the Google step itself, the Maps link jumps to its box instead of reloading the same page', () => {
    expect(googleHealthFixHref('mapsLink', true, 'GOOGLE_PROFILE')).toBe('#google-link')
    expect(googleHealthFixHref('reviewLink', true, 'GOOGLE_PROFILE')).toBe('/dashboard/setup/review-qr')
    expect(googleHealthFixHref('address', true, 'GOOGLE_PROFILE')).toBe('/profile/address')
  })
})
