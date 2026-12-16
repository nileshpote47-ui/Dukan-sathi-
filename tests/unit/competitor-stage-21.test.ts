import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CUSTOMER_GROUP_MAX, CUSTOMER_GROUP_SUGGESTIONS, CUSTOMER_GROUPS_MAX } from '@/lib/config/customers'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import {
  ALL_GROUPS,
  cleanGroupName,
  groupCounts,
  groupFilterFrom,
  groupQuery,
  inGroup,
  isGroupNameValid,
  matchGroup,
  sameFilter,
  sameGroup,
} from '@/lib/customers/groups'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { INTAKE_KEYS } from '@/lib/synqora/intake'
import {
  contactBatchSchema,
  contactInputSchema,
  contactUpdateSchema,
  groupRemoveSchema,
  groupRenameSchema,
} from '@/lib/validation/publishing'

/*
 * Competitor features, stage 21 (owner's choice 2026-12-15): customer groups. One group of the owner's own words per
 * customer, used to show and send to one group at a time. No AI, no credit; the group name is never sent to customers.
 */

const MIGRATION = 'supabase/migrations/20261215070523_customer_groups.sql'
// The group limit is checked once per statement since this migration (a rename of many customers at 20 groups).
const LIMIT_MIGRATION = 'supabase/migrations/20261215073507_customer_groups_statement_check.sql'
const ID = '7b0c6d56-4d0e-4a43-9d2c-2f4d6f8f0a11'

describe('group names', () => {
  it('tidies spaces the way the database checks them', () => {
    expect(cleanGroupName('  घाऊक   ग्राहक ')).toBe('घाऊक ग्राहक')
    expect(cleanGroupName('a\tb\nc')).toBe('a b c')
    expect(cleanGroupName(null)).toBe('')
    expect(cleanGroupName('   ')).toBe('')
  })

  it('allows 1 to 30 letters after tidying (Marathi letters counted one by one)', () => {
    expect(isGroupNameValid('शेतकरी')).toBe(true)
    expect(isGroupNameValid('   ')).toBe(false)
    expect(isGroupNameValid('क'.repeat(CUSTOMER_GROUP_MAX))).toBe(true)
    expect(isGroupNameValid('क'.repeat(CUSTOMER_GROUP_MAX + 1))).toBe(false)
    expect(isGroupNameValid(`  ${'a'.repeat(CUSTOMER_GROUP_MAX)}  `)).toBe(true)
  })

  it('treats letter case and extra spaces as the same group, keeping the shop’s own spelling', () => {
    expect(sameGroup('Wholesale', ' wholesale ')).toBe(true)
    expect(sameGroup('Wholesale', 'Retail')).toBe(false)
    expect(sameGroup('', '')).toBe(false)
    expect(sameGroup(null, 'a')).toBe(false)
    expect(matchGroup('  WHOLESALE ', ['Farmers', 'Wholesale'])).toBe('Wholesale')
    expect(matchGroup('  नवे   ग्राहक ', ['Farmers'])).toBe('नवे ग्राहक')
    expect(matchGroup('   ', ['Farmers'])).toBe('')
  })

  it('counts customers per group, in alphabetical order, and leaves out customers without one', () => {
    const counts = groupCounts([{ group: 'शेतकरी' }, { group: 'घाऊक' }, { group: 'शेतकरी' }, { group: null }, {}, { group: '  ' }])
    expect(counts).toEqual([
      { name: 'घाऊक', count: 1 },
      { name: 'शेतकरी', count: 2 },
    ])
    expect(groupCounts([])).toEqual([])
  })
})

describe('showing one group at a time', () => {
  const groups = ['Farmers', 'Wholesale']

  it('shows everyone, one group (any letter case) or those without a group', () => {
    expect(inGroup({ group: 'Farmers' }, ALL_GROUPS)).toBe(true)
    expect(inGroup({ group: null }, ALL_GROUPS)).toBe(true)
    expect(inGroup({ group: 'farmers' }, { kind: 'group', name: 'Farmers' })).toBe(true)
    expect(inGroup({ group: 'Wholesale' }, { kind: 'group', name: 'Farmers' })).toBe(false)
    expect(inGroup({ group: null }, { kind: 'none' })).toBe(true)
    expect(inGroup({ group: 'Farmers' }, { kind: 'none' })).toBe(false)
  })

  it('opens a link only on a group the shop has, else everyone', () => {
    expect(groupFilterFrom('farmers', groups)).toEqual({ kind: 'group', name: 'Farmers' })
    expect(groupFilterFrom(['Wholesale', 'Farmers'], groups)).toEqual({ kind: 'group', name: 'Wholesale' })
    expect(groupFilterFrom('Somebody else', groups)).toEqual(ALL_GROUPS)
    expect(groupFilterFrom(undefined, groups)).toEqual(ALL_GROUPS)
    expect(groupFilterFrom(undefined, groups, '1')).toEqual({ kind: 'none' })
    expect(groupFilterFrom(undefined, groups, 'yes')).toEqual(ALL_GROUPS)
    // A named group wins over "without a group".
    expect(groupFilterFrom('Farmers', groups, '1')).toEqual({ kind: 'group', name: 'Farmers' })
  })

  it('builds links that open the same filter again, with Marathi names kept safe in the address', () => {
    for (const name of ['Farmers', 'नेहमीचे ग्राहक', 'A & B?']) {
      const query = groupQuery({ kind: 'group', name })
      const params = new URLSearchParams(query.slice(1))
      expect(groupFilterFrom(params.get('group') ?? undefined, [name])).toEqual({ kind: 'group', name })
    }
    expect(groupQuery(ALL_GROUPS)).toBe('')
    expect(groupQuery({ kind: 'none' })).toBe('?ungrouped=1')
    expect(sameFilter({ kind: 'group', name: 'Farmers' }, { kind: 'group', name: 'farmers' })).toBe(true)
    expect(sameFilter({ kind: 'none' }, ALL_GROUPS)).toBe(false)
  })
})

describe('the rules match the database', () => {
  const migration = readFileSync(MIGRATION, 'utf8')
  const limit = readFileSync(LIMIT_MIGRATION, 'utf8')

  it('has the same length and per-shop limits as the migration', () => {
    expect(migration).toContain(`char_length(customer_group) between 1 and ${CUSTOMER_GROUP_MAX}`)
    expect(limit).toMatch(new RegExp(`\\) > ${CUSTOMER_GROUPS_MAX}\\s+\\) then`))
    expect(limit).toContain(`at most ${CUSTOMER_GROUPS_MAX} customer groups`)
    for (const event of ['insert', 'update']) {
      expect(limit).toMatch(new RegExp(`after ${event} on public\\.whatsapp_contacts\\s+referencing new table as new_rows\\s+for each statement`))
    }
    expect(migration).toContain("btrim(regexp_replace(customer_group, '\\s+', ' ', 'g'))")
  })

  it('checks the group in every customer form, and only the owner’s own words are accepted', () => {
    expect(contactUpdateSchema.safeParse({ id: ID, name: 'Ramesh', group: 'शेतकरी' }).success).toBe(true)
    expect(contactUpdateSchema.safeParse({ id: ID, name: 'Ramesh', group: '' }).success).toBe(true)
    expect(contactUpdateSchema.safeParse({ id: ID, name: 'Ramesh' }).success).toBe(true)
    expect(contactUpdateSchema.safeParse({ id: ID, name: 'Ramesh', group: 'x'.repeat(CUSTOMER_GROUP_MAX + 1) }).success).toBe(false)
    const add = { name: 'Ramesh', phone: '9876543210', optInSource: 'in_person', consent: true }
    expect(contactInputSchema.safeParse({ ...add, group: 'घाऊक' }).success).toBe(true)
    expect(contactInputSchema.safeParse({ ...add, group: 'x'.repeat(CUSTOMER_GROUP_MAX + 1) }).success).toBe(false)
    const batch = { customers: [{ name: 'Ramesh', phone: '9876543210' }], optInSource: 'in_person', consent: true }
    expect(contactBatchSchema.safeParse({ ...batch, group: 'शेतकरी' }).success).toBe(true)
    expect(contactBatchSchema.safeParse({ ...batch, group: 'x'.repeat(CUSTOMER_GROUP_MAX + 1) }).success).toBe(false)
  })

  it('needs a real name to rename or remove a group', () => {
    expect(groupRenameSchema.safeParse({ from: 'Farmers', to: 'शेतकरी' }).success).toBe(true)
    expect(groupRenameSchema.safeParse({ from: 'Farmers', to: '   ' }).success).toBe(false)
    expect(groupRenameSchema.safeParse({ from: '', to: 'Farmers' }).success).toBe(false)
    expect(groupRemoveSchema.safeParse({ name: 'Farmers' }).success).toBe(true)
    expect(groupRemoveSchema.safeParse({ name: ' ' }).success).toBe(false)
  })

  it('limits renaming and removing groups', () => {
    expect(RATE_LIMITS.customer_group).toEqual({ limit: 30, windowSeconds: 600 })
  })
})

describe('what it never does', () => {
  const sources = [
    'lib/customers/groups.ts',
    'lib/services/customer-groups.ts',
    'components/customers/group-field.tsx',
    'components/customers/group-manage.tsx',
    'components/customers/send-list.tsx',
    'app/dashboard/customers/page.tsx',
  ].map((path) => [path, readFileSync(path, 'utf8')] as const)

  it('uses no AI and no credit', () => {
    for (const [path, source] of sources) {
      expect(source, path).not.toMatch(/services\/ai|generateMarketingContent|withUsage|reserveUsage/)
    }
  })

  it('never puts the group name in what customers get', () => {
    const sendList = readFileSync('components/customers/send-list.tsx', 'utf8')
    // The shared message, or (stage 30) the customer's own message built only from the approved greeting.
    expect(sendList).toContain('whatsAppSendLink(customer.phone, customer.message || text)')
    for (const path of ['lib/customers/offer.ts', 'lib/customers/festival-offer.ts', 'lib/ready/item-list.ts']) {
      expect(readFileSync(path, 'utf8'), path).not.toMatch(/customer_group|\.group\b/)
    }
  })

  it('never sends groups to Synqora (the customer list is never in the study, only the shop’s own customers line)', () => {
    expect(INTAKE_KEYS.join(' ')).not.toMatch(/group/i)
    const intake = readFileSync('lib/synqora/intake.ts', 'utf8')
    expect(intake).not.toMatch(/customer_group|whatsapp_contacts/)
  })

  it('saves the group only for the owner’s own customers, through the server', () => {
    const service = readFileSync('lib/services/customer-groups.ts', 'utf8')
    expect(service).toContain("import 'server-only'")
    expect(service.match(/\.eq\('owner_id', ctx\.user\.id\)/g)?.length).toBe(2)
    const actions = readFileSync('app/dashboard/accounts/actions.ts', 'utf8')
    expect(actions).toContain("allowRequest('customer_group')")
    expect(actions).toContain('groupRenameSchema.safeParse(input)')
    expect(actions).toContain('groupRemoveSchema.safeParse(input)')
  })
})

describe('words', () => {
  const keys = Object.keys(en).filter((k) => k.startsWith('customers.group.'))

  it('has every word in Marathi, Hindi and English, with a suggestion word for each ready group', () => {
    expect(keys.length).toBeGreaterThanOrEqual(25)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], `mr ${key}`).toBeTruthy()
      expect(hi[key as keyof typeof hi], `hi ${key}`).toBeTruthy()
    }
    for (const suggestion of CUSTOMER_GROUP_SUGGESTIONS) expect(keys).toContain(`customers.group.suggest.${suggestion}`)
    for (const suggestion of CUSTOMER_GROUP_SUGGESTIONS) {
      const key = `customers.group.suggest.${suggestion}` as const
      for (const word of [en[key], mr[key] ?? '', hi[key] ?? '']) expect([...word].length).toBeLessThanOrEqual(CUSTOMER_GROUP_MAX)
    }
  })

  it('keeps the placeholders in every language', () => {
    for (const key of keys) {
      const want = (en[key as keyof typeof en].match(/\{\w+\}/g) ?? []).sort()
      expect(((mr[key as keyof typeof mr] ?? '').match(/\{\w+\}/g) ?? []).sort(), `mr ${key}`).toEqual(want)
      expect(((hi[key as keyof typeof hi] ?? '').match(/\{\w+\}/g) ?? []).sort(), `hi ${key}`).toEqual(want)
    }
  })

  it('says a group is not a WhatsApp group, and the change link names the group', () => {
    expect(mr['customers.group.help']).toContain('WhatsApp ग्रुप नाही')
    expect(hi['customers.group.help']).toContain('WhatsApp ग्रुप नहीं')
    expect(en['customers.group.help']).toContain('not a WhatsApp group')
    // Competitor features stage 28 added the last visit to the same link.
    // Feature cleanup (2026-12-17): groups are hidden, so the edit link names only the name.
    expect(mr['customers.edit.open']).toBe('नाव बदला')
    expect(en['customers.edit.open']).toBe('Change name')
    expect(hi['customers.edit.open']).toBe('नाम बदलें')
  })
})
