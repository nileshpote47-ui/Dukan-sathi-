import { describe, expect, it } from 'vitest'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { CONTENT_STATUSES, CONTENT_TYPES } from '@/lib/config/content'
import { MEDIA_ASSET_TYPES, MEDIA_SOURCE_TYPES, MEDIA_STATUSES, SCENE_TRANSITIONS, SCENE_TYPES } from '@/lib/config/media'
import { ACCOUNT_STATUSES, CHANNELS, CONNECTORS, JOB_STATUSES, OPT_IN_SOURCES, PUBLISHING_ERROR_CODES, PUBLISHING_TABS } from '@/lib/config/publishing'
import { BUSINESS_CATEGORIES } from '@/lib/config/categories'
import { CONTACT_METHODS, PROMOTIONAL_STYLES, TONES } from '@/lib/config/marketing'
import { FEATURE_KEYS, PAYMENT_STATUSES } from '@/lib/config/billing'
import { NAV_GROUPS } from '@/lib/config/navigation'
import { FESTIVAL_SLUGS } from '@/lib/config/festivals'
import { RANGE_PRESETS } from '@/lib/analytics/range'
import { SETUP_STATUSES, SETUP_STEPS } from '@/lib/config/setup'
import { WEBSITE_TEMPLATES } from '@/lib/config/website'
import { SETUP_GUIDES, guideKey } from '@/lib/setup/guides'
import { MORNING_LINE_COUNT, SPECIAL_DAY_SLUGS } from '@/lib/config/greetings'
import { RATE_CARD_TITLES, READY_PICTURE_SIZE_KEYS, READY_TOOLS } from '@/lib/config/ready'

/**
 * Pages build these keys from config values (`t(\`media.filter.${type}\` as MessageKey)`),
 * so TypeScript cannot see a missing one — the button or badge just renders empty.
 */
const families: [string, readonly string[]][] = [
  ['contentType', CONTENT_TYPES],
  ['contentStatus', CONTENT_STATUSES],
  ['media.filter', MEDIA_ASSET_TYPES],
  ['media.type', MEDIA_ASSET_TYPES],
  ['media.source', MEDIA_SOURCE_TYPES],
  ['media.status', MEDIA_STATUSES],
  ['reel.sceneType', SCENE_TYPES],
  ['reel.transition', SCENE_TRANSITIONS],
  ['publishing.channel', CHANNELS],
  ['publishing.status', JOB_STATUSES],
  ['publishing.tab', PUBLISHING_TABS],
  ['publishing.empty', PUBLISHING_TABS],
  ['publishing.error', PUBLISHING_ERROR_CODES],
  ['publishing.accounts', CONNECTORS],
  ['publishing.accounts.status', ACCOUNT_STATUSES],
  ['publishing.contacts.source', OPT_IN_SOURCES],
  ['category', BUSINESS_CATEGORIES],
  ['tone', TONES],
  ['promotionalStyle', PROMOTIONAL_STYLES],
  ['contactMethod', CONTACT_METHODS],
  ['billing.entitlement', FEATURE_KEYS],
  ['billing.feature', FEATURE_KEYS],
  ['billing.payment', PAYMENT_STATUSES],
  ['nav.group', NAV_GROUPS.filter((g) => g !== 'main')],
  ['festival', FESTIVAL_SLUGS],
  ['analytics.range', RANGE_PRESETS],
  ['setup.status', SETUP_STATUSES],
  ['publishing.accounts.access', CONNECTORS],
  ['setup.website.template', WEBSITE_TEMPLATES],
  // Competitor features stage 2: ready pictures and the greeting library.
  ['greet.festival', FESTIVAL_SLUGS],
  ['greet.day', SPECIAL_DAY_SLUGS.flatMap((slug) => [`${slug}.name`, `${slug}.title`, `${slug}.line`])],
  ['greet.morning', Array.from({ length: MORNING_LINE_COUNT }, (_, i) => String(i + 1))],
  ['ready.rate.heading', RATE_CARD_TITLES],
  ['ready.rate.picture', RATE_CARD_TITLES],
  ['ready.size', READY_PICTURE_SIZE_KEYS],
  ['ready.card.missing', ['contact', 'address', 'qr']],
  ['ready', ['rate', 'card', 'greet', 'review', 'upi', 'join', 'stand', 'festGreet'].flatMap((key) => [`${key}.title`, `${key}.desc`])],
  // Feature cleanup stage 3: the tabs inside each ready group.
  ['ready.tab', READY_TOOLS],
]

describe('config-driven translation keys', () => {
  it.each(families)('every %s.* key exists in English', (prefix, values) => {
    const missing = values.map((v) => `${prefix}.${v}`).filter((k) => !(k in en))
    expect(missing).toEqual([])
  })
})

describe('setup journey words (Phase 10, Stage D)', () => {
  it('every step has a title, meaning, reason and a full written guide', () => {
    const keys = SETUP_STEPS.flatMap((step) => [
      `setup.step.${step}.title`,
      `setup.step.${step}.body`,
      `setup.step.${step}.why`,
      `setup.guide.${step}.before`,
      `setup.guide.${step}.next`,
      ...SETUP_GUIDES[step].map((_, i) => guideKey(step, i + 1)),
    ])
    expect(keys.filter((k) => !(k in en))).toEqual([])
    // No stray guide lines beyond the icons (each line has its icon).
    for (const step of SETUP_STEPS) expect(guideKey(step, SETUP_GUIDES[step].length + 1) in en).toBe(false)
  })

  it('every status detail, prepared field and Meta step word exists', () => {
    const keys = [
      ...['optional', 'approved', 'draft', 'closed', 'googleChecking', 'reconnect'].map((d) => `setup.detail.${d}`),
      ...['name', 'category', 'address', 'phone', 'whatsapp', 'hours', 'description', 'facebookBio', 'instagramBio'].map((f) => `setup.copy.${f}`),
      ...['facebook', 'instagram'].flatMap((c) => ['connectTitle', 'connectHelp', 'connect', 'done'].map((k) => `setup.${c}.${k}`)),
    ]
    expect(keys.filter((k) => !(k in en))).toEqual([])
  })

  it('never asks for a password or the phone code', () => {
    const guideText = Object.entries(en).filter(([key]) => key.startsWith('setup.guide.')).map(([, text]) => text.toLowerCase())
    for (const text of guideText) expect(text).not.toMatch(/password|otp|पासवर्ड/)
  })
})

describe('Marathi and Hindi are complete', () => {
  // Phase 10, Stage B: every key, admin and test-payment texts included (the owner reads Marathi). Brand names
  // (Instagram, YouTube…) are listed with the same spelling so nothing falls back by accident.
  it.each([
    ['mr', mr],
    ['hi', hi],
  ] as const)('%s has every key', (_code, dict) => {
    expect(Object.keys(en).filter((key) => !(key in dict))).toEqual([])
  })

  it.each([
    ['mr', mr],
    ['hi', hi],
  ] as const)('%s keeps every {placeholder} of the English text', (_code, dict) => {
    const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
    const wrong = Object.entries(en).filter(([key, text]) => key in dict && names(dict[key as keyof typeof dict]!).join() !== names(text).join())
    expect(wrong.map(([key]) => key)).toEqual([])
  })
})
