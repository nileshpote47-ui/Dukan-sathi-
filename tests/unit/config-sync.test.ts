import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUSINESS_CATEGORIES } from '@/lib/config/categories'
import { CONTENT_STATUSES, CONTENT_TYPES } from '@/lib/config/content'
import { LANGUAGE_CODES } from '@/lib/config/languages'
import { APP_MODES } from '@/lib/config/modes'
import {
  CROP_KINDS,
  CROP_SOWN_EARLIEST,
  CROP_STEP_DAY_MAX,
  CROP_STEP_TEXT_MAX,
  CROP_STEP_TEXT_MIN,
  CROP_STEPS_PER_CROP_MAX,
  CROPS_PER_CUSTOMER_MAX,
} from '@/lib/config/crops'
import { OFFERING_KINDS, OFFERINGS_MAX } from '@/lib/config/offerings'
import { WEEKDAYS } from '@/lib/config/opening-hours'
import { CONTACT_METHODS, PROMOTIONAL_STYLES, TONES } from '@/lib/config/marketing'
import { BUCKET_MAX_BYTES, MEDIA_ASSET_TYPES, MEDIA_MIME_TYPES, MEDIA_SOURCE_TYPES, MEDIA_STATUSES, MEDIA_BUCKET, MEDIA_MAX_BYTES, VIDEO_MAX_BYTES, VIDEO_MIME_TYPE } from '@/lib/config/media'
import { POSTER_LAYOUTS } from '@/lib/config/poster-templates'
import { SETUP_PATHS, SETUP_QUESTION_TOPICS, SETUP_STEPS } from '@/lib/config/setup'
import { RESERVED_SITE_SLUGS, WEBSITE_BUCKET, WEBSITE_STATUSES, WEBSITE_TEMPLATES } from '@/lib/config/website'
import {
  BILLING_INTERVALS,
  BILLING_PROVIDERS,
  PAYMENT_TYPES,
  PRODUCT_SLUGS,
  SUBSCRIPTION_PROVIDERS,
  FEATURE_KEYS,
  FREE_PLAN_SLUG,
  LEDGER_STATES,
  LEDGER_TRANSACTION_TYPES,
  PAID_PLAN_SLUGS,
  PAYMENT_STATUSES,
  SUBSCRIPTION_STATUSES,
} from '@/lib/config/billing'
import {
  ACCOUNT_STATUSES,
  CHANNELS,
  JOB_STATUSES,
  OPT_IN_SOURCES,
  OWNER_OPT_IN_SOURCES,
  PUBLISH_MODES,
  PUBLISHING_ERROR_CODES,
  SOCIAL_PROVIDERS,
  WHATSAPP_MESSAGE_STATUSES,
} from '@/lib/config/publishing'
import { en } from '@/lib/i18n/messages/en'
import { METRIC_STATUSES } from '@/services/publishing/types'

const migrationsDir = join(__dirname, '../../supabase/migrations')
const migrationFiles = readdirSync(migrationsDir).sort()
const read = (files: string[]) => files.map((f) => readFileSync(join(migrationsDir, f), 'utf8')).join('\n')
const allMigrations = read(migrationFiles)

/**
 * Values in the latest column definition of the form `<column> text ... check (<column> in (...))`.
 * Only column definitions count, not other constraints that mention the column.
 */
function checkValues(column: string, migration?: string): string[] {
  const source = migration ? read(migrationFiles.filter((f) => f.includes(migration))) : allMigrations
  const pattern = new RegExp(`\\b${column} text\\b[^,]*?check \\(${column} in \\(([^)]*)\\)`, 'g')
  const found = [...source.matchAll(pattern)].at(-1)
  if (!found) throw new Error(`No check constraint for ${column}`)
  return [...found[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
}

describe('config matches the database', () => {
  it('business categories', () => {
    expect(checkValues('business_category')).toEqual([...BUSINESS_CATEGORIES])
  })

  it('languages', () => {
    expect(checkValues('preferred_language')).toEqual([...LANGUAGE_CODES])
  })

  it('content types, statuses and content language', () => {
    // Content types: the workflow migration's column checks, replaced by named constraints when CAROUSEL was added.
    for (const name of ['content_items_content_type_check', 'content_templates_content_type_check']) {
      const latest = [...allMigrations.matchAll(new RegExp(`${name}\\s+check \\(content_type in \\(([^)]*)\\)\\)`, 'g'))].at(-1)
      expect(latest, name).toBeDefined()
      expect([...latest![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...CONTENT_TYPES])
    }
    expect(checkValues('status', 'content_workflow')).toEqual([...CONTENT_STATUSES])
    // Content items' language (the Synqora study has its own language column: tests/unit/competitor-stage-19.test.ts).
    expect(checkValues('language', 'content_workflow')).toEqual([...LANGUAGE_CODES])
    expect(checkValues('content_language')).toEqual([...LANGUAGE_CODES])
  })

  it('marketing preference options', () => {
    expect(checkValues('tone')).toEqual([...TONES])
    expect(checkValues('promotional_style')).toEqual([...PROMOTIONAL_STYLES])
    expect(checkValues('preferred_contact_method')).toEqual([...CONTACT_METHODS])
  })

  it('media asset types, sources, statuses and file types', () => {
    // Asset and file types: replaced by named constraints in the reel video migration (latest wins).
    const latest = (name: string) => [...allMigrations.matchAll(new RegExp(`${name}\\s+check \\(\\w+ in \\(([^)]*)\\)\\)`, 'g'))].at(-1)?.[1] ?? ''
    expect([...latest('media_assets_asset_type_check').matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...MEDIA_ASSET_TYPES])
    expect([...latest('media_assets_mime_type_check').matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...MEDIA_MIME_TYPES, VIDEO_MIME_TYPE])
    // Source types: the media migration's column check, extended later by a named constraint (latest wins).
    const sourceTypes = [...allMigrations.matchAll(/media_assets_source_type_check\s+check \(source_type in \(([^)]*)\)\)/g)].at(-1)
    expect(sourceTypes ? [...sourceTypes[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : checkValues('source_type', 'media_engine')).toEqual([...MEDIA_SOURCE_TYPES])
    expect(checkValues('status', 'media_engine')).toEqual([...MEDIA_STATUSES])
  })

  it('storage bucket matches the media config', () => {
    const media = read(migrationFiles.filter((f) => f.includes('media_engine')))
    expect(media).toContain(`values ('${MEDIA_BUCKET}', '${MEDIA_BUCKET}', false, ${MEDIA_MAX_BYTES}, array[${MEDIA_MIME_TYPES.map((m) => `'${m}'`).join(', ')}])`)
    expect(media).toContain(`file_size between 1 and ${MEDIA_MAX_BYTES}`)
    // Reel videos: larger files (videos only), MP4 allowed, MP4 uploads only into videos/ or publishing/.
    const video = read(migrationFiles.filter((f) => f.endsWith('_reel_video.sql')))
    expect(video).toContain(`file_size between 1 and ${VIDEO_MAX_BYTES} and (asset_type = 'VIDEO' or file_size <= ${MEDIA_MAX_BYTES})`)
    expect(video).toContain(`file_size_limit = ${BUCKET_MAX_BYTES}`)
    expect(video).toContain(`'${VIDEO_MIME_TYPE}']`)
    expect(video).toContain("(storage.foldername(name))[2] in ('videos', 'publishing')")
  })

  it('every seeded content template has a poster layout (Phase 2 templates are reused)', () => {
    const slugs = [...allMigrations.matchAll(/^\s+\('([a-z-]+)', '[^']+', '(?:POST|OFFER|POSTER|REEL|WHATSAPP|FESTIVAL|OTHER)'/gm)].map((m) => m[1])
    expect(slugs.length).toBeGreaterThanOrEqual(7)
    for (const slug of slugs) expect(POSTER_LAYOUTS[slug], slug).toBeDefined()
  })

  it('billing lists (per table)', () => {
    const billing = read(migrationFiles.filter((f) => f.endsWith('_billing.sql')))
    const tableCheck = (table: string, column: string) => {
      const start = billing.indexOf(`create table public.${table} (`)
      const block = billing.slice(start, billing.indexOf('\n);', start))
      const found = new RegExp(`\\b${column} text\\b[^,]*?check \\(${column} in \\(([^)]*)\\)`).exec(block)
      if (start < 0 || !found) throw new Error(`No check for ${table}.${column}`)
      return [...found[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
    }
    // Feature keys: the billing migration's original list, extended by later migrations (latest wins).
    const featureChecks = [...allMigrations.matchAll(/feature_key_check\s+check \(feature_key in \(([^)]*)\)\)/g)]
    const latestFeatures = (table: string) => {
      const found = [...allMigrations.matchAll(new RegExp(`${table}_feature_key_check\\s+check \\(feature_key in \\(([^)]*)\\)\\)`, 'g'))].at(-1)
      return [...(found ?? featureChecks.at(-1))![1].matchAll(/'([^']+)'/g)].map((m) => m[1])
    }
    expect(latestFeatures('plan_entitlements')).toEqual([...FEATURE_KEYS])
    expect(latestFeatures('usage_ledger')).toEqual([...FEATURE_KEYS])
    expect(tableCheck('plan_entitlements', 'feature_key')).toEqual(FEATURE_KEYS.filter((f) => f !== 'social_publishing' && f !== 'direct_poster' && f !== 'voiceover' && f !== 'ai_video'))
    expect(tableCheck('business_subscriptions', 'status')).toEqual([...SUBSCRIPTION_STATUSES])
    expect(tableCheck('business_subscriptions', 'provider')).toEqual([...BILLING_PROVIDERS])
    // Later widened by a named constraint (latest wins): complimentary subscriptions.
    const providers = [...allMigrations.matchAll(/business_subscriptions_provider_check\s+check \(provider in \(([^)]*)\)\)/g)].at(-1)
    expect([...providers![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...SUBSCRIPTION_PROVIDERS])
    expect(tableCheck('billing_payments', 'status')).toEqual([...PAYMENT_STATUSES])
    // Competitor features stage 35: how often a subscription is charged (named check, added later).
    const intervals = [...allMigrations.matchAll(/business_subscriptions_billing_interval_check\s+check \(billing_interval in \(([^)]*)\)\)/g)].at(-1)
    expect([...intervals![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...BILLING_INTERVALS])
    expect(tableCheck('usage_ledger', 'transaction_type')).toEqual([...LEDGER_TRANSACTION_TYPES])
    expect(tableCheck('usage_ledger', 'state')).toEqual([...LEDGER_STATES])
    // The latest usage function lists the same features.
    const featureLists = [...allMigrations.matchAll(/p_feature not in \(([^)]*)\)/g)]
    expect([...featureLists.at(-1)![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...FEATURE_KEYS])
    // Seeded plans: free + the purchasable plans, each with every feature.
    for (const slug of [FREE_PLAN_SLUG, ...PAID_PLAN_SLUGS]) {
      expect(allMigrations).toMatch(new RegExp(`\\('${slug}', '`))
      for (const feature of FEATURE_KEYS) expect(allMigrations).toContain(`('${slug}', '${feature}', `)
    }
  })

  it('publishing lists (per table)', () => {
    const publishing = read(migrationFiles.filter((f) => f.endsWith('_publishing.sql')))
    const tableCheck = (table: string, column: string) => {
      const start = publishing.indexOf(`create table public.${table} (`)
      const block = publishing.slice(start, publishing.indexOf('\n);', start))
      const found = new RegExp(`\\b${column} text\\b[^,]*?check \\(${column} in \\(([^)]*)\\)`).exec(block)
      if (start < 0 || !found) throw new Error(`No check for ${table}.${column}`)
      return [...found[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
    }
    expect(tableCheck('social_accounts', 'channel')).toEqual([...CHANNELS])
    expect(tableCheck('publishing_jobs', 'channel')).toEqual([...CHANNELS])
    expect(tableCheck('social_accounts', 'provider')).toEqual([...SOCIAL_PROVIDERS])
    expect(tableCheck('social_accounts', 'status')).toEqual([...ACCOUNT_STATUSES])
    expect(tableCheck('publishing_jobs', 'status')).toEqual([...JOB_STATUSES])
    expect(tableCheck('publishing_jobs', 'publish_mode')).toEqual([...PUBLISH_MODES])
    expect(tableCheck('publishing_jobs', 'error_code')).toEqual([...PUBLISHING_ERROR_CODES])
    expect(tableCheck('whatsapp_messages', 'status')).toEqual([...WHATSAPP_MESSAGE_STATUSES])
    // The first list is what owners choose; competitor features stage 33 widened the check with 'qr_join' (latest wins).
    expect(tableCheck('whatsapp_contacts', 'opt_in_source')).toEqual([...OWNER_OPT_IN_SOURCES])
    const optIn = [...allMigrations.matchAll(/whatsapp_contacts_opt_in_source_check\s+check \(opt_in_source in \(([^)]*)\)\)/g)].at(-1)
    expect([...optIn![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...OPT_IN_SOURCES])
    // The database's retry rule mirrors isRetryableError().
    expect(publishing).toContain("p_error_code not in ('INVALID_MEDIA', 'INVALID_CONTENT', 'SCHEDULING_ERROR')")
  })

  it('engagement snapshot statuses (analytics)', () => {
    const migration = read(migrationFiles.filter((f) => f.endsWith('_analytics_owner.sql')))
    const block = migration.slice(migration.indexOf('create table public.publishing_metrics ('))
    const found = /\bstatus text\b[^,]*?check \(status in \(([^)]*)\)/.exec(block)
    expect([...found![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...METRIC_STATUSES])
  })

  it('Lite/Pro modes, products and services, weekly opening hours (Phase 10)', () => {
    expect(checkValues('preferred_mode')).toEqual([...APP_MODES])
    expect(checkValues('kind', 'lite_modes_profile')).toEqual([...OFFERING_KINDS])
    const migration = read(migrationFiles.filter((f) => f.endsWith('_lite_modes_profile.sql')))
    expect(migration).toContain(`>= ${OFFERINGS_MAX} then`)
    const days = /foreach v_day in array array\[([^\]]*)\]/.exec(migration)
    expect([...days![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...WEEKDAYS])
  })

  it('one-time products and the free month (Phase 10, Stage E)', () => {
    expect(checkValues('slug', 'lite_payment')).toEqual([...PRODUCT_SLUGS])
    expect(checkValues('provider', 'lite_payment')).toEqual([...BILLING_PROVIDERS])
    const types = [...allMigrations.matchAll(/billing_payments_payment_type_check\s+check \(payment_type in \(([^)]*)\)\)/g)].at(-1)
    expect([...types![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...PAYMENT_TYPES])
    const migration = read(migrationFiles.filter((f) => f.endsWith('_lite_payment.sql')))
    for (const slug of PRODUCT_SLUGS) expect(migration).toContain(`'${slug}'`)
    expect(migration).toContain("provider = 'free_month' then interval '0'")
  })

  it('setup journey and website lists (Phase 10, Stage D)', () => {
    const migration = read(migrationFiles.filter((f) => f.endsWith('_setup_journey.sql')))
    expect(checkValues('setup_path', 'setup_journey')).toEqual([...SETUP_PATHS])
    expect(checkValues('template', 'setup_journey')).toEqual([...WEBSITE_TEMPLATES])
    expect(checkValues('status', 'setup_journey')).toEqual([...WEBSITE_STATUSES])
    // The step lists were widened later (competitor features stage 26: WhatsApp Business), so the latest
    // definition counts: the later-steps check, the question step check and setup_question_begin()'s own list.
    const quoted = (found: RegExpMatchArray | undefined) => [...found![1].matchAll(/'([^']+)'/g)].map((m) => m[1])
    expect(quoted([...allMigrations.matchAll(/later_steps <@ array\[([^\]]*)\]/g)].at(-1))).toEqual([...SETUP_STEPS])
    expect(quoted([...allMigrations.matchAll(/check \(step in \(([^)]*)\)\)/g)].at(-1))).toEqual([...SETUP_QUESTION_TOPICS])
    expect(quoted([...allMigrations.matchAll(/p_step not in \(([^)]*)\)/g)].at(-1))).toEqual([...SETUP_QUESTION_TOPICS])
    const reserved = /select p_slug = any \(array\[([^\]]*)\]/.exec(migration)
    expect([...reserved![1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...RESERVED_SITE_SLUGS])
    expect(migration).toContain(`'${WEBSITE_BUCKET}'`)
  })

  it('farmers\' crops and the crop reminder plan (competitor features stage 29)', () => {
    const migration = read(migrationFiles.filter((f) => f.endsWith('_customer_crops.sql')))
    // Both tables carry the same crop list.
    const lists = [...migration.matchAll(/\bcrop text\b[^,]*?check \(crop in \(([^)]*)\)/g)]
    expect(lists).toHaveLength(2)
    for (const list of lists) expect([...list[1].matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...CROP_KINDS])
    expect(checkValues('crop')).toEqual([...CROP_KINDS])
    expect(migration).toContain(`sown_on >= date '${CROP_SOWN_EARLIEST}'`)
    expect(migration).toContain(`k.contact_id = c.contact_id) > ${CROPS_PER_CUSTOMER_MAX}`)
    expect(migration).toContain(`) > ${CROP_STEPS_PER_CROP_MAX}`)
    expect(migration).toContain(`day_after between 1 and ${CROP_STEP_DAY_MAX}`)
    expect(migration).toContain(`char_length(message) between ${CROP_STEP_TEXT_MIN} and ${CROP_STEP_TEXT_MAX}`)
  })

  it('every category has an English label', () => {
    for (const id of BUSINESS_CATEGORIES) expect(en[`category.${id}`]).toBeTruthy()
  })
})
