import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CUSTOMER_AWAY_DAYS, CUSTOMER_LIST_MAX, LAST_VISIT_EARLIEST } from '@/lib/config/customers'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { customerFileRows, type FileCustomerRow, headerColumn, HEADER_NAMES, readCustomerFile } from '@/lib/customers/customer-file'
import { ALL_GROUPS, AWAY_PARAM, groupFilterFrom, groupQuery, inGroup, sameFilter } from '@/lib/customers/groups'
import { daysSinceVisit, isAway, isValidVisitDay, visitDayFromFile, visitLabel } from '@/lib/customers/visits'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { INTAKE_KEYS } from '@/lib/synqora/intake'
import { contactImportSchema, contactUpdateSchema } from '@/lib/validation/publishing'

/*
 * Competitor features, stage 28 (owner's choice "ग्राहकाची शेवटची भेट", 2026-12-16; report feature 16): the owner
 * notes the day a customer last came ("आज आले" or a date in the edit form); customers who have not come for
 * CUSTOMER_AWAY_DAYS days show together and can be sent an offer one at a time. Only a date is kept; nothing is
 * sent by the app, no AI, no credit.
 */

const TODAY = '2026-12-16'
const ID = '5b0c2a9e-3a55-4c1e-9f0a-8f8c0b1d2e3f'
const LANGS = { en, mr, hi } as const
const read = (path: string) => readFileSync(path, 'utf8')
const migration = read('supabase/migrations/20261216043104_customer_last_visit.sql')

describe('the last visit day', () => {
  it('accepts only real days from 2020 until today', () => {
    expect(isValidVisitDay(TODAY, TODAY)).toBe(true)
    expect(isValidVisitDay('2020-01-01', TODAY)).toBe(true)
    expect(isValidVisitDay('2019-12-31', TODAY)).toBe(false)
    expect(isValidVisitDay('2026-12-17', TODAY)).toBe(false)
    expect(isValidVisitDay('2026-02-30', TODAY)).toBe(false)
    expect(isValidVisitDay('2026-04-31', TODAY)).toBe(false)
    expect(isValidVisitDay('16-12-2026', TODAY)).toBe(false)
    expect(isValidVisitDay('', TODAY)).toBe(false)
  })

  it('counts whole calendar days, and only a noted visit can be "away"', () => {
    expect(daysSinceVisit(TODAY, TODAY)).toBe(0)
    expect(daysSinceVisit('2026-12-15', TODAY)).toBe(1)
    expect(daysSinceVisit('2025-12-16', TODAY)).toBe(365)
    expect(daysSinceVisit('2024-02-28', '2024-03-01')).toBe(2)
    expect(daysSinceVisit(null, TODAY)).toBeNull()
    expect(daysSinceVisit(undefined, TODAY)).toBeNull()
    expect(CUSTOMER_AWAY_DAYS).toBe(30)
    expect(isAway('2026-11-17', TODAY)).toBe(false) // 29 days
    expect(isAway('2026-11-16', TODAY)).toBe(true) // 30 days
    expect(isAway(null, TODAY)).toBe(false)
  })

  it('says today, yesterday or how many days ago', () => {
    expect(visitLabel(TODAY, TODAY)).toEqual({ kind: 'today' })
    expect(visitLabel('2026-12-15', TODAY)).toEqual({ kind: 'yesterday' })
    expect(visitLabel('2026-12-04', TODAY)).toEqual({ kind: 'days', days: 12, away: false })
    expect(visitLabel('2026-10-01', TODAY)).toEqual({ kind: 'days', days: 76, away: true })
    expect(visitLabel(null, TODAY)).toBeNull()
  })

  it('mirrors the database: the earliest day, no day after today (India time), owners-only rows', () => {
    expect(migration).toContain(`check (last_visit_on >= date '${LAST_VISIT_EARLIEST}')`)
    expect(migration).toContain("(now() at time zone 'Asia/Kolkata')::date")
    expect(migration).toMatch(/revoke execute on function public\.whatsapp_contacts_last_visit_guard\(\) from public, anon, authenticated/)
    expect(migration).toContain('add column last_visit_on date')
    // Only a date: no time, place, amount or anything else about the visit.
    expect(migration).not.toMatch(/add column (?!last_visit_on)/)
  })
})

describe('the "not come for a long time" list', () => {
  const customers = [
    { id: 'a', group: 'Farmers', away: true },
    { id: 'b', group: null, away: false },
    { id: 'c', group: null, away: true },
  ]

  it('is a filter like a group: ?away=1, chosen only when the link asks', () => {
    expect(AWAY_PARAM).toBe('away')
    expect(groupFilterFrom(undefined, ['Farmers'], undefined, '1')).toEqual({ kind: 'away' })
    expect(groupFilterFrom(['1'] as unknown as string, [], undefined, ['1'])).toEqual({ kind: 'away' })
    expect(groupFilterFrom(undefined, [], undefined, '0')).toEqual(ALL_GROUPS)
    // A group named in the link wins, then "no group".
    expect(groupFilterFrom('farmers', ['Farmers'], undefined, '1')).toEqual({ kind: 'group', name: 'Farmers' })
    expect(groupFilterFrom(undefined, ['Farmers'], '1', '1')).toEqual({ kind: 'none' })
    expect(groupQuery({ kind: 'away' })).toBe('?away=1')
    expect(sameFilter({ kind: 'away' }, { kind: 'away' })).toBe(true)
    expect(sameFilter({ kind: 'away' }, ALL_GROUPS)).toBe(false)
  })

  it('shows only the customers who have not come for a long time', () => {
    expect(customers.filter((c) => inGroup(c, { kind: 'away' })).map((c) => c.id)).toEqual(['a', 'c'])
    expect(customers.filter((c) => inGroup(c, { kind: 'group', name: 'farmers' })).map((c) => c.id)).toEqual(['a'])
    expect(inGroup({ group: null }, { kind: 'away' })).toBe(false)
  })

  it('is worked out on the server for every "send to my customers" list, only for customers who still want messages', () => {
    for (const page of ['app/dashboard/customers/send/page.tsx', 'app/dashboard/customers/festival/page.tsx', 'app/dashboard/ready/review/page.tsx', 'app/dashboard/ready/list/page.tsx']) {
      const source = read(page)
      expect(source, page).toContain('away: isAway(c.last_visit_on, todayKey)')
      expect(source, page).toContain('.filter((c) => !c.opted_out_at)')
    }
    expect(read('app/dashboard/customers/send/page.tsx')).toContain('params[AWAY_PARAM]')
    const list = read('components/customers/send-list.tsx')
    expect(list).toContain("t('customers.away.chip'")
    expect(list).toContain('whatsAppSendLink(customer.phone, customer.message || text)')
  })
})

describe('saving a last visit', () => {
  it('takes a day from 2020 until today, empty to remove, or nothing to leave it', () => {
    const base = { id: ID, name: 'Asha', birthdayDay: '', birthdayMonth: '', group: '' }
    const today = new Date().toISOString().slice(0, 10)
    expect(contactUpdateSchema.safeParse({ ...base, lastVisit: '2024-05-01' }).success).toBe(true)
    expect(contactUpdateSchema.safeParse({ ...base, lastVisit: '' }).success).toBe(true)
    expect(contactUpdateSchema.safeParse(base).data?.lastVisit).toBeUndefined()
    expect(contactUpdateSchema.safeParse({ ...base, lastVisit: '2019-12-31' }).success).toBe(false)
    expect(contactUpdateSchema.safeParse({ ...base, lastVisit: '2999-01-01' }).success).toBe(false)
    expect(contactUpdateSchema.safeParse({ ...base, lastVisit: '01-05-2024' }).success).toBe(false)
    expect(contactUpdateSchema.safeParse({ ...base, lastVisit: today.replace(/-\d\d$/, '-32') }).success).toBe(false)
    const file = { optInSource: 'in_person', consent: true, customers: [{ name: 'A', phone: '9876543210', group: '', lastVisit: '2025-01-02' }] }
    expect(contactImportSchema.safeParse(file).success).toBe(true)
    expect(contactImportSchema.safeParse({ ...file, customers: [{ ...file.customers[0], lastVisit: '2999-01-01' }] }).success).toBe(false)
  })

  it('"आज आले" saves today (India time) for the owner’s own customer only, behind a rate limit', () => {
    const service = read('lib/services/publishing.ts')
    const mark = service.slice(service.indexOf('export async function markWhatsAppContactVisit'), service.indexOf('export async function optOutWhatsAppContact'))
    expect(mark).toContain('const day = istDateKey(new Date())')
    expect(mark).toContain('.update({ last_visit_on: day })')
    expect(mark).toContain(".eq('owner_id', ctx.user.id)")
    expect(mark).toContain(".eq('id', contactId)")
    const actions = read('app/dashboard/accounts/actions.ts')
    const action = actions.slice(actions.indexOf('export async function markVisitAction'), actions.indexOf('export async function optOutContactAction'))
    expect(action).toContain('await requireOnboardedBusiness()')
    expect(action).toContain('idSchema.safeParse(contactId)')
    expect(action).toContain("allowRequest('customer_visit')")
    expect(RATE_LIMITS.customer_visit).toEqual({ limit: 200, windowSeconds: 600 })
    // The edit form's date is written only when it is sent; '' removes it.
    expect(service).toContain("...(input.lastVisit === undefined ? {} : { last_visit_on: input.lastVisit || null })")
  })
})

describe('the customer file', () => {
  const row: FileCustomerRow = {
    name: 'Asha',
    phone_e164: '+919876543210',
    customer_group: null,
    birthday_day: null,
    birthday_month: null,
    last_visit_on: '2026-11-02',
    opted_out_at: null,
    opt_in_source: 'in_person',
    opt_in_at: '2026-12-01T05:00:00Z',
  }

  it('downloads the last visit after the birthday, as YYYY-MM-DD', () => {
    const words = { yes: 'Yes', no: 'No', source: (s: string) => s, day: (iso: string) => iso.slice(0, 10) }
    expect(customerFileRows([row], words)[0]).toEqual(['Asha', '98765 43210', null, null, null, '2026-11-02', 'Yes', 'in_person', '2026-12-01'])
    expect(read('app/dashboard/customers/file/download/route.ts')).toContain('last_visit_on')
  })

  it('knows the column by its name in every language', () => {
    for (const lang of ['en', 'mr', 'hi'] as const) {
      const word = LANGS[lang]['customers.file.col.lastVisit'] ?? ''
      expect(HEADER_NAMES.lastVisit.map((n) => n.toLocaleLowerCase('en'))).toContain(word.toLocaleLowerCase('en'))
      expect(headerColumn(word)).toBe('lastVisit')
    }
    expect(headerColumn('Last visit date')).toBe('lastVisit')
    expect(headerColumn('शेवटची भेट (तारीख)')).toBe('lastVisit')
  })

  it('reads YYYY-MM-DD and day-first dates; a wrong or future day is left out and counted', () => {
    expect(visitDayFromFile('2026-11-02', TODAY)).toBe('2026-11-02')
    expect(visitDayFromFile('02-11-2026', TODAY)).toBe('2026-11-02')
    expect(visitDayFromFile('2/11/2026', TODAY)).toBe('2026-11-02')
    expect(visitDayFromFile('02.11.2026', TODAY)).toBe('2026-11-02')
    expect(visitDayFromFile('31-02-2026', TODAY)).toBeNull()
    expect(visitDayFromFile('17-12-2026', TODAY)).toBeNull()
    expect(visitDayFromFile('2019-05-01', TODAY)).toBeNull()
    expect(visitDayFromFile('last week', TODAY)).toBeNull()
    const text = 'Name,Mobile,Last visit\nA,9876543210,05/11/2026\nB,9822012345,2027-01-01\nC,9970011111,'
    const file = readCustomerFile(text, { existingPhones: [], existingGroups: [], room: CUSTOMER_LIST_MAX, todayKey: TODAY })
    expect(file.customers.map((c) => [c.name, c.lastVisit])).toEqual([
      ['A', '2026-11-05'],
      ['B', undefined],
      ['C', undefined],
    ])
    expect(file.notes.badVisit).toBe(1)
  })

  it('sends the last visit of new customers only (customers already in the list never change)', () => {
    const service = read('lib/services/publishing.ts')
    const importer = service.slice(service.indexOf('export async function importWhatsAppContacts'), service.indexOf('export async function updateWhatsAppContact'))
    expect(importer).toContain('last_visit_on: customer.lastVisit || null')
    expect(importer).toContain('ignoreDuplicates: true')
    expect(read('components/customers/customer-file-import.tsx')).toContain('lastVisit,')
  })
})

describe('privacy and words', () => {
  it('is never sent to Synqora and is named in the privacy policy', () => {
    // (`customers` there is the shop's own one-line answer about who its customers are, not the customer list.)
    expect(INTAKE_KEYS.join(' ')).not.toMatch(/visit/i)
    expect(read('lib/synqora/intake.ts')).not.toMatch(/last_visit|whatsapp_contacts/)
    expect(read('app/privacy/page.tsx')).toContain('the day they last came to your shop (only the date')
  })

  it('has every word in English, Marathi and Hindi with the same placeholders', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('customers.visit.') || k.startsWith('customers.away.'))
    expect(keys.length).toBeGreaterThanOrEqual(17)
    for (const key of [...keys, 'customers.file.col.lastVisit', 'customers.file.note.badVisit', 'customers.edit.open']) {
      const want = ((en as Record<string, string>)[key].match(/\{\w+\}/g) ?? []).sort()
      for (const lang of ['mr', 'hi'] as const) {
        const value = (LANGS[lang] as Record<string, string>)[key]
        expect(value, `${lang} ${key}`).toBeTruthy()
        expect((value.match(/\{\w+\}/g) ?? []).sort(), `${lang} ${key}`).toEqual(want)
      }
    }
    expect(mr['customers.visit.mark']).toBe('आज आले')
    // Feature cleanup (2026-12-17): last visit is hidden, so the edit link names only the name.
    expect(mr['customers.edit.open']).toBe('नाव बदला')
  })
})
