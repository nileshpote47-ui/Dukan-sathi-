import { describe, expect, it } from 'vitest'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { CONTENT_STATUSES, CONTENT_TYPES, QUICK_ACTION_TYPES } from '@/lib/config/content'
import { MEDIA_ASSET_TYPES, MEDIA_SOURCE_TYPES, MEDIA_STATUSES, SCENE_TRANSITIONS, SCENE_TYPES } from '@/lib/config/media'
import { ACCOUNT_STATUSES, CHANNELS, CONNECTORS, JOB_STATUSES, OPT_IN_SOURCES, PUBLISHING_ERROR_CODES, PUBLISHING_TABS } from '@/lib/config/publishing'
import { BUSINESS_CATEGORIES } from '@/lib/config/categories'
import { CONTACT_METHODS, PROMOTIONAL_STYLES, TONES } from '@/lib/config/marketing'
import { FEATURE_KEYS, PAYMENT_STATUSES } from '@/lib/config/billing'
import { NAV_GROUPS } from '@/lib/config/navigation'
import { FESTIVAL_SLUGS } from '@/lib/config/festivals'
import { RANGE_PRESETS } from '@/lib/analytics/range'

/**
 * Pages build these keys from config values (`t(\`media.filter.${type}\` as MessageKey)`),
 * so TypeScript cannot see a missing one — the button or badge just renders empty.
 */
const families: [string, readonly string[]][] = [
  ['contentType', CONTENT_TYPES],
  ['contentStatus', CONTENT_STATUSES],
  ['quickAction', QUICK_ACTION_TYPES],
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
  ['nav.group', NAV_GROUPS.filter((g) => g !== 'home')],
  ['festival', FESTIVAL_SLUGS],
  ['analytics.range', RANGE_PRESETS],
]

describe('config-driven translation keys', () => {
  it.each(families)('every %s.* key exists in English', (prefix, values) => {
    const missing = values.map((v) => `${prefix}.${v}`).filter((k) => !(k in en))
    expect(missing).toEqual([])
  })
})

describe('Marathi and Hindi cover the owner-facing app', () => {
  // English on purpose: admin pages, test-only payment texts and brand/channel names.
  const englishOnPurpose = (key: string) =>
    key === 'app.name' ||
    key.startsWith('admin.') ||
    key.startsWith('billing.mock') ||
    key.startsWith('publishing.channel.') ||
    ['publishing.accounts.meta', 'publishing.accounts.whatsapp', 'publishing.accounts.youtube', 'publishing.accounts.google_business_profile'].includes(key)

  it.each([
    ['mr', mr],
    ['hi', hi],
  ] as const)('%s has every owner-facing key', (_code, dict) => {
    const missing = Object.keys(en).filter((key) => !englishOnPurpose(key) && !(key in dict))
    expect(missing).toEqual([])
  })
})
