import { describe, expect, it } from 'vitest'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { REQUIRED_STEPS, SETUP_QUESTION_TOPICS, SETUP_STEPS, guideCheckedOn, setupStepPath, stepFromSlug } from '@/lib/config/setup'
import { PROFILE_RETURN_TARGETS, stepHref } from '@/lib/profile/journey'
import { SETUP_GUIDES, SETUP_STEP_ICONS } from '@/lib/setup/guides'
import { hasWhatsAppNumber, summarizeSetup, type SetupFacts } from '@/lib/setup/status'

// Competitor features stage 26 (owner's report 2026-12-15, feature 1): an optional "WhatsApp Business" step in the
// setup journey. Done only when the shop's WhatsApp number is saved; never required, so "setup complete", the
// finish mark and the free Starter month do not change.

const MAPS = 'https://maps.app.goo.gl/AbCdEf123'
const REVIEW = 'https://g.page/r/CAbCdEf123/review'

const facts = (over: Partial<SetupFacts> = {}, setup: Partial<NonNullable<SetupFacts['setup']>> = {}): SetupFacts => ({
  profileDone: true,
  setup: { setup_path: 'MANUAL', later_steps: [], google_submitted_at: null, google_review_url: null, completed_at: null, ...setup },
  website: null,
  googleMapsUrl: null,
  accounts: [],
  ...over,
})
const whatsapp = (summary: ReturnType<typeof summarizeSetup>) => summary.steps.find((s) => s.step === 'WHATSAPP')!

describe('the WhatsApp Business step', () => {
  it('is the last step, with its own page, guide, icon and question topic', () => {
    expect(SETUP_STEPS.at(-1)).toBe('WHATSAPP')
    expect(stepFromSlug('whatsapp')).toBe('WHATSAPP')
    expect(setupStepPath('WHATSAPP')).toBe('/dashboard/setup/whatsapp')
    expect(SETUP_QUESTION_TOPICS).toContain('WHATSAPP')
    expect(SETUP_STEP_ICONS.WHATSAPP).toBeTruthy()
    expect(SETUP_GUIDES.WHATSAPP).toHaveLength(8)
    expect(guideCheckedOn('WHATSAPP')).toBe('2026-12-15')
  })

  it('is never required, on either path', () => {
    expect(REQUIRED_STEPS.MANUAL).not.toContain('WHATSAPP')
    expect(REQUIRED_STEPS.AUTOMATIC).not.toContain('WHATSAPP')
    for (const path of ['MANUAL', 'AUTOMATIC'] as const) {
      expect(whatsapp(summarizeSetup(facts({}, { setup_path: path })))).toMatchObject({ required: false })
    }
    expect(whatsapp(summarizeSetup(facts({ setup: null })))).toMatchObject({ required: false })
  })

  it('Done only with a saved WhatsApp number; "Later" never counts as Done', () => {
    expect(whatsapp(summarizeSetup(facts()))).toMatchObject({ status: 'NOT_STARTED', detail: 'optional' })
    expect(whatsapp(summarizeSetup(facts({ whatsappNumber: '9876543210' }))).status).toBe('DONE')
    expect(whatsapp(summarizeSetup(facts({ whatsappNumber: '+91 98765 43210' }))).status).toBe('DONE')
    expect(whatsapp(summarizeSetup(facts({ whatsappNumber: '98765' }))).status).toBe('NOT_STARTED')
    expect(whatsapp(summarizeSetup(facts({}, { later_steps: ['WHATSAPP'] }))).status).toBe('LATER')
    // A saved number wins over "Later".
    expect(whatsapp(summarizeSetup(facts({ whatsappNumber: '9876543210' }, { later_steps: ['WHATSAPP'] }))).status).toBe('DONE')
  })

  it('does not change "setup complete", the count or the next step', () => {
    const allDone = facts(
      { googleMapsUrl: MAPS, accounts: [{ channel: 'FACEBOOK', status: 'CONNECTED' }, { channel: 'INSTAGRAM', status: 'CONNECTED' }] },
      { google_review_url: REVIEW },
    )
    // Without the WhatsApp number the setup is still complete; with it nothing more is counted.
    expect(summarizeSetup(allDone)).toMatchObject({ complete: true, doneCount: 4, requiredCount: 4, next: null })
    expect(summarizeSetup({ ...allDone, whatsappNumber: '9876543210' })).toMatchObject({ complete: true, doneCount: 4, requiredCount: 4 })
    // It is never offered as the next step: required steps come first, and it is not one.
    expect(summarizeSetup(facts({ googleMapsUrl: MAPS })).next?.step).toBe('FACEBOOK')
    expect(summarizeSetup(facts({ googleMapsUrl: MAPS, metaLive: false })).next?.step).toBe('REVIEW_QR')
  })

  it('hasWhatsAppNumber counts digits only', () => {
    expect(hasWhatsAppNumber(null)).toBe(false)
    expect(hasWhatsAppNumber(undefined)).toBe(false)
    expect(hasWhatsAppNumber('')).toBe(false)
    expect(hasWhatsAppNumber('abc defg hij')).toBe(false)
    expect(hasWhatsAppNumber('98765 43210')).toBe(true)
  })

  it('the save-number button goes to the contact question and comes back to the step', () => {
    expect(PROFILE_RETURN_TARGETS).toContain('whatsapp')
    expect(stepHref('contact', 'whatsapp')).toBe('/profile/contact?back=whatsapp')
  })
})

describe('the WhatsApp Business words', () => {
  const keys = [
    ...['title', 'body', 'why'].map((k) => `setup.step.WHATSAPP.${k}`),
    'setup.guide.WHATSAPP.before',
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `setup.guide.WHATSAPP.${n}`),
    'setup.guide.WHATSAPP.next',
    ...['done', 'messagesTitle', 'messagesHelp', 'greetingLabel', 'awayLabel', 'greeting', 'away', 'numberTitle', 'numberHelp', 'numberSave', 'numberChange'].map(
      (k) => `setup.whatsapp.${k}`,
    ),
  ]

  it('exist in English, Marathi and Hindi', () => {
    expect(keys).toHaveLength(24)
    for (const dict of [en, mr, hi] as Record<string, string>[]) expect(keys.filter((k) => !dict[k])).toEqual([])
  })

  it('never ask for a password or the phone code, in any language', () => {
    for (const dict of [en, mr, hi] as Record<string, string>[]) {
      for (const key of keys) expect(dict[key].toLowerCase()).not.toMatch(/password|otp|पासवर्ड|ओटीपी/)
    }
    // The code is to be typed only into WhatsApp, and told to nobody (us included).
    expect(en['setup.guide.WHATSAPP.4']).toMatch(/only inside WhatsApp.*not even us/i)
    expect(hi['setup.guide.WHATSAPP.4']).toContain('हमें भी नहीं')
    expect(mr['setup.guide.WHATSAPP.4']).toContain('आम्हालाही नाही')
  })

  it('the ready messages carry only the shop name and nothing invented', () => {
    for (const dict of [en, mr, hi] as Record<string, string>[]) {
      expect(dict['setup.whatsapp.greeting']).toContain('{shop}')
      expect(dict['setup.whatsapp.greeting'] + dict['setup.whatsapp.away']).not.toMatch(/₹|%|offer|discount|सूट|ऑफर|free|मोफत|मुफ्त/i)
      expect(dict['setup.whatsapp.done']).toContain('{number}')
    }
  })
})
