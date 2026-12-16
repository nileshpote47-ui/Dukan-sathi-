import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isBusinessProfileApproved, isMetaAppLive } from '@/services/publishing/env'
import { acceptNewAccounts, allowedChannels, freeSlots, limitsPerChannel, planAllowsChannel, usableAccountIds } from '@/lib/billing/channels'
import { HIDDEN_CHANNELS } from '@/lib/config/hidden'
import { CHANNELS, type Channel } from '@/lib/config/publishing'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'

const free = { allowed_channels: ['FACEBOOK', 'INSTAGRAM'], max_connected_accounts: 2, max_accounts_per_channel: 1 }
/** Free before Phase 10 Stage D: one account in total. Still supported as plan data. */
const oneAccount = { allowed_channels: ['FACEBOOK', 'INSTAGRAM'], max_connected_accounts: 1 }
const starter = { allowed_channels: ['FACEBOOK', 'INSTAGRAM', 'GOOGLE_BUSINESS_PROFILE'], max_connected_accounts: null }
const growth = { allowed_channels: [...CHANNELS], max_connected_accounts: null }

const incoming = (channel: Channel, externalId: string) => ({ channel, externalId })
const existing = (channel: Channel, id: string, status = 'CONNECTED', connected_at = '2026-11-20T00:00:00Z') => ({
  id: `${channel}-${id}`,
  channel,
  external_account_id: id,
  status,
  connected_at,
})

describe('plan channels', () => {
  it('Free: Facebook or Instagram only; Growth has every shown channel; Google Business Profile and YouTube are hidden', () => {
    const shown = CHANNELS.filter((c) => !HIDDEN_CHANNELS.includes(c))
    expect(HIDDEN_CHANNELS).toEqual(['YOUTUBE', 'GOOGLE_BUSINESS_PROFILE'])
    expect(allowedChannels(free)).toEqual(['INSTAGRAM', 'FACEBOOK'])
    expect(planAllowsChannel(free, 'WHATSAPP')).toBe(false)
    // Feature cleanup (owner's choice 2026-12-17): hidden even where plan data lists them.
    expect(planAllowsChannel(starter, 'GOOGLE_BUSINESS_PROFILE')).toBe(false)
    expect(planAllowsChannel(starter, 'YOUTUBE')).toBe(false)
    expect(planAllowsChannel(starter, 'WHATSAPP')).toBe(false)
    expect(allowedChannels(growth)).toEqual(shown)
    // Missing data (older rows) means no restriction rather than a broken page.
    expect(allowedChannels({ allowed_channels: null, max_connected_accounts: null })).toEqual(shown)
  })

  it('Free connects one Facebook Page AND one Instagram account (one per channel)', () => {
    const metaLogin = [incoming('FACEBOOK', 'page_1'), incoming('FACEBOOK', 'page_2'), incoming('INSTAGRAM', 'ig_1'), incoming('INSTAGRAM', 'ig_2')]
    expect(acceptNewAccounts(free, metaLogin, [], 'INSTAGRAM')).toEqual([incoming('INSTAGRAM', 'ig_1')])
    expect(acceptNewAccounts(free, metaLogin, [], 'FACEBOOK')).toEqual([incoming('FACEBOOK', 'page_1')])
    // Without a choice: the first of each channel.
    expect(acceptNewAccounts(free, metaLogin, [])).toEqual([incoming('FACEBOOK', 'page_1'), incoming('INSTAGRAM', 'ig_1')])
    // The Page is connected → Instagram still fits; a second Page does not.
    expect(acceptNewAccounts(free, metaLogin, [existing('FACEBOOK', 'page_1')], 'INSTAGRAM')).toEqual([incoming('INSTAGRAM', 'ig_1')])
    expect(acceptNewAccounts(free, [incoming('FACEBOOK', 'page_2')], [existing('FACEBOOK', 'page_1')], 'FACEBOOK')).toEqual([])
    // Reconnecting the same account is always fine; a disconnected account frees its channel.
    expect(acceptNewAccounts(free, metaLogin, [existing('FACEBOOK', 'page_1', 'EXPIRED')], 'FACEBOOK')).toEqual([incoming('FACEBOOK', 'page_1')])
    expect(acceptNewAccounts(free, [incoming('FACEBOOK', 'page_2')], [existing('FACEBOOK', 'page_1', 'DISCONNECTED')], 'FACEBOOK')).toEqual([incoming('FACEBOOK', 'page_2')])
    expect(acceptNewAccounts(free, [incoming('WHATSAPP', 'wa_1')], [])).toEqual([])
    // Slots: per channel and in total.
    expect(freeSlots(free, [])).toBe(2)
    expect(freeSlots(free, [existing('FACEBOOK', 'p')], 'FACEBOOK')).toBe(0)
    expect(freeSlots(free, [existing('FACEBOOK', 'p')], 'INSTAGRAM')).toBe(1)
    expect(freeSlots(free, [existing('FACEBOOK', 'p'), existing('INSTAGRAM', 'i')])).toBe(0)
    expect(limitsPerChannel(free)).toBe(true)
  })

  it('a plan with ONE account in total still takes only the chosen channel', () => {
    const metaLogin = [incoming('FACEBOOK', 'page_1'), incoming('INSTAGRAM', 'ig_1')]
    expect(acceptNewAccounts(oneAccount, metaLogin, [], 'INSTAGRAM')).toEqual([incoming('INSTAGRAM', 'ig_1')])
    expect(acceptNewAccounts(oneAccount, metaLogin, [])).toHaveLength(1)
    expect(acceptNewAccounts(oneAccount, metaLogin, [existing('FACEBOOK', 'page_1')], 'INSTAGRAM')).toEqual([])
    expect(freeSlots(oneAccount, [existing('FACEBOOK', 'p')])).toBe(0)
    expect(freeSlots(oneAccount, [], 'INSTAGRAM')).toBe(1)
  })

  it('Starter connects several Facebook, Instagram and Google accounts, but no WhatsApp or YouTube', () => {
    const login = [incoming('FACEBOOK', 'p'), incoming('INSTAGRAM', 'i')]
    expect(acceptNewAccounts(starter, login, [existing('GOOGLE_BUSINESS_PROFILE', 'g')])).toEqual(login)
    expect(acceptNewAccounts(starter, [incoming('YOUTUBE', 'y')], [])).toEqual([])
    expect(freeSlots(starter, [existing('FACEBOOK', 'p')])).toBe(Infinity)
  })

  it('after moving down to Free only the first connected account of each allowed channel can be used', () => {
    const accounts = [
      existing('INSTAGRAM', 'i', 'CONNECTED', '2026-11-21T00:00:00Z'),
      existing('FACEBOOK', 'p', 'CONNECTED', '2026-11-20T00:00:00Z'),
      existing('FACEBOOK', 'p2', 'CONNECTED', '2026-11-22T00:00:00Z'),
      existing('WHATSAPP', 'w', 'CONNECTED', '2026-11-19T00:00:00Z'),
    ]
    expect([...usableAccountIds(free, accounts)]).toEqual(['FACEBOOK-p', 'INSTAGRAM-i'])
    expect([...usableAccountIds(oneAccount, accounts)]).toEqual(['FACEBOOK-p'])
    expect(usableAccountIds(growth, accounts).size).toBe(4)
    expect(usableAccountIds(starter, accounts).has('WHATSAPP-w')).toBe(false)
  })
})

describe('plan channel data and texts', () => {
  it('the migration lists exactly the app channels and seeds every plan', () => {
    const dir = join(__dirname, '../../supabase/migrations')
    const sql = readdirSync(dir).filter((f) => f.endsWith('_plan_channels.sql')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
    expect(sql).toContain(`allowed_channels <@ array[${CHANNELS.map((c) => `'${c}'`).join(', ')}]`)
    for (const slug of ['free', 'starter', 'growth', 'premium']) expect(sql).toContain(`('${slug}', array[`)
  })

  it('messages exist in English, Marathi and Hindi', () => {
    const keys = Object.keys(en).filter((k) => !k.startsWith('admin.') && /planChannel|planAccounts|plan_channel|plan_accounts|choose_one|planOnly|planLimit|onePerChannel|notInPlan|billing\.channels|connectedAccounts|accountsPerChannel/.test(k))
    expect(keys.length).toBeGreaterThanOrEqual(10)
    for (const dict of [mr, hi] as Record<string, string>[]) for (const key of keys) expect(dict[key], key).toBeTruthy()
  })
})

describe('Google Business Profile availability', () => {
  afterEach(() => vi.unstubAllEnvs())
  it('stays "coming soon" until Google grants API access (tests with the mock provider are unaffected)', () => {
    vi.stubEnv('PUBLISHING_PROVIDER', '')
    vi.stubEnv('GBP_API_ACCESS', '')
    expect(isBusinessProfileApproved()).toBe(false)
    vi.stubEnv('GBP_API_ACCESS', 'approved')
    expect(isBusinessProfileApproved()).toBe(true)
    vi.stubEnv('GBP_API_ACCESS', '')
    vi.stubEnv('PUBLISHING_PROVIDER', 'mock')
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(isBusinessProfileApproved()).toBe(true)
  })
})

describe('Meta app Live switch (owner\'s decision 2026-12-11)', () => {
  afterEach(() => vi.unstubAllEnvs())
  it('is Live only with META_APP_LIVE=on (or mock publishing), and "off" forces not Live for tests of that path', () => {
    vi.stubEnv('PUBLISHING_PROVIDER', '')
    vi.stubEnv('META_APP_LIVE', '')
    expect(isMetaAppLive()).toBe(false)
    vi.stubEnv('META_APP_LIVE', 'on')
    expect(isMetaAppLive()).toBe(true)
    vi.stubEnv('META_APP_LIVE', '')
    vi.stubEnv('PUBLISHING_PROVIDER', 'mock')
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(isMetaAppLive()).toBe(true)
    vi.stubEnv('META_APP_LIVE', 'off')
    expect(isMetaAppLive()).toBe(false)
  })
})
