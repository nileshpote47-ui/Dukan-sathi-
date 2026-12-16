import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { toCsv } from '@/lib/analytics/csv'
import { CUSTOMER_BATCH_MAX, CUSTOMER_FILE_MAX_KB, CUSTOMER_GROUP_MAX, CUSTOMER_LIST_MAX } from '@/lib/config/customers'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import {
  csvDelimiter,
  customerFileRows,
  FILE_COLUMNS,
  filePhone,
  type FileCustomerRow,
  type FileReadOptions,
  headerColumn,
  HEADER_NAMES,
  looksLikeSpreadsheetFile,
  parseCsv,
  readCustomerFile,
} from '@/lib/customers/customer-file'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { INTAKE_KEYS } from '@/lib/synqora/intake'
import { contactImportSchema } from '@/lib/validation/publishing'

/*
 * Competitor features, stage 22 (owner's choice "ग्राहक यादी CSV", 2026-12-15): "माझे ग्राहक" downloads as a CSV file
 * and customers who agreed can be added from a CSV file. The file is read only on the owner's phone; nothing is saved
 * until the owner checks the list and ticks once. No AI, no credit.
 */

const NONE: FileReadOptions = { existingPhones: [], existingGroups: [], room: CUSTOMER_LIST_MAX }
const LANGS = { en, mr, hi } as const
const colWord = (lang: keyof typeof LANGS, column: (typeof FILE_COLUMNS)[number]) => LANGS[lang][`customers.file.col.${column}`] ?? ''

describe('reading CSV text', () => {
  it('finds the separator of the first line (comma, semicolon or tab), ignoring quoted ones', () => {
    expect(csvDelimiter('a,b,c\n1;2;3')).toBe(',')
    expect(csvDelimiter('a;b;c\n')).toBe(';')
    expect(csvDelimiter('a\tb\tc')).toBe('\t')
    expect(csvDelimiter('"a,b,c";d;e')).toBe(';')
    expect(csvDelimiter('just one cell')).toBe(',')
  })

  it('reads quoted cells with separators, quotes and line breaks, and drops the BOM', () => {
    const text = '﻿Name,Note\r\n"Patil, Ramesh","He said ""hi""\nthen left"\r\nSita,ok'
    expect(parseCsv(text)).toEqual([
      ['Name', 'Note'],
      ['Patil, Ramesh', 'He said "hi"\nthen left'],
      ['Sita', 'ok'],
    ])
  })

  it('keeps blank lines as records so row numbers match the spreadsheet', () => {
    expect(parseCsv('a,b\n\n1,2\n')).toEqual([['a', 'b'], [''], ['1', '2']])
  })

  it('reads what the download writes, cell for cell', () => {
    const header = FILE_COLUMNS.map((c) => colWord('mr', c))
    const rows = [['पाटील, रमेश', '98765 43210', 'घाऊक', 5, 11, 'हो', 'दुकानात', '2026-12-15']]
    const records = parseCsv(toCsv(header, rows))
    expect(records[0]).toEqual(header)
    expect(records[1]).toEqual(rows[0].map(String))
  })
})

describe('column names', () => {
  it('knows the download’s own column names in Marathi, Hindi and English', () => {
    const read = ['name', 'phone', 'group', 'bdayDay', 'bdayMonth', 'wants'] as const
    for (const lang of ['en', 'mr', 'hi'] as const) {
      for (const column of read) {
        expect(headerColumn(colWord(lang, column)), `${lang} ${column}`).toBe(column)
        expect(HEADER_NAMES[column].map((n) => n.toLocaleLowerCase('en'))).toContain(colWord(lang, column).toLocaleLowerCase('en'))
      }
      // How they agreed and the day added are never read from a file.
      expect(headerColumn(colWord(lang, 'source')), lang).toBeNull()
      expect(headerColumn(colWord(lang, 'added')), lang).toBeNull()
    }
  })

  it('knows common names people type, with spaces, colons and stars tidied', () => {
    expect(headerColumn('  Mobile No. : ')).toBe('phone')
    expect(headerColumn('Mob')).toBe('phone')
    expect(headerColumn('Phone 1 - Value')).toBe('phone')
    expect(headerColumn('WhatsApp Number*')).toBe('phone')
    expect(headerColumn('मोबाईल')).toBe('phone')
    expect(headerColumn('Customer Name')).toBe('name')
    expect(headerColumn('First Name')).toBe('name')
    expect(headerColumn('ग्राहकाचे नाव')).toBe('name')
    expect(headerColumn('Customer group')).toBe('group')
    expect(headerColumn('Birthday (Month)')).toBe('bdayMonth')
    expect(headerColumn('जन्मदिन दिन')).toBe('bdayDay')
    expect(headerColumn('Amount')).toBeNull()
    expect(headerColumn('')).toBeNull()
  })
})

describe('reading the owner’s file', () => {
  it('reads a simple list without column names: name first, number second', () => {
    const read = readCustomerFile('Ramesh Patil,9876543210\nसीता,+91 98220 12345\n', NONE)
    expect(read.customers).toEqual([
      { row: 1, name: 'Ramesh Patil', phone: '+919876543210', group: '' },
      { row: 2, name: 'सीता', phone: '+919822012345', group: '' },
    ])
    expect(read.notes.badPhone).toEqual([])
  })

  it('guesses the number column when it comes first or after a serial number', () => {
    expect(readCustomerFile('9876543210,Ramesh\n', NONE).customers[0]).toMatchObject({ name: 'Ramesh', phone: '+919876543210' })
    expect(readCustomerFile('1,Ramesh,9876543210\n2,Sita,9822012345', NONE).customers.map((c) => c.name)).toEqual(['Ramesh', 'Sita'])
  })

  it('reads the download (Marathi column names, groups, birthdays, “No” customers left out)', () => {
    const header = FILE_COLUMNS.map((c) => colWord('mr', c))
    const text = toCsv(header, [
      ['रमेश', '98765 43210', 'घाऊक', 5, 11, '2026-12-10', mr['customers.file.yes'], 'दुकानात', '2026-12-15'],
      ['सीता', '98220 12345', '', '', '', '', mr['customers.file.yes'], 'दुकानात', '2026-12-15'],
      ['गणेश', '99700 11111', 'शेतकरी', '', '', '', mr['customers.file.no'], 'दुकानात', '2026-12-15'],
    ])
    const read = readCustomerFile(text, { ...NONE, todayKey: '2026-12-16' })
    expect(read.customers).toEqual([
      { row: 2, name: 'रमेश', phone: '+919876543210', group: 'घाऊक', birthdayDay: '5', birthdayMonth: '11', lastVisit: '2026-12-10' },
      { row: 3, name: 'सीता', phone: '+919822012345', group: '' },
    ])
    expect(read.notes.saidNo).toBe(1)
    expect(read.newGroups).toEqual(['घाऊक'])
  })

  it('treats the “No” word of every language as no messages', () => {
    for (const lang of ['en', 'mr', 'hi'] as const) {
      const text = `${colWord(lang, 'name')},${colWord(lang, 'phone')},${colWord(lang, 'wants')}\nA,9876543210,${LANGS[lang]['customers.file.no']}\nB,9822012345,${LANGS[lang]['customers.file.yes']}`
      const read = readCustomerFile(text, NONE)
      expect(read.notes.saidNo, lang).toBe(1)
      expect(read.customers.map((c) => c.name), lang).toEqual(['B'])
    }
  })

  it('reads a Google Contacts export, choosing the column with real numbers', () => {
    const text = 'Name,Phone 1 - Label,Phone 1 - Value\nRamesh,Mobile,+91 98765 43210\nSita,Home,098220 12345'
    expect(readCustomerFile(text, NONE).customers.map((c) => c.phone)).toEqual(['+919876543210', '+919822012345'])
  })

  it('reads semicolon files from Excel and the guard quote the download puts before + numbers', () => {
    const text = 'Name;Mobile\nRamesh;9876543210\nJohn;\'+447911123456'
    expect(readCustomerFile(text, NONE).customers.map((c) => c.phone)).toEqual(['+919876543210', '+447911123456'])
  })

  it('counts the rows without a real number, with the spreadsheet’s row numbers', () => {
    const read = readCustomerFile('Name,Mobile\nRamesh,9876543210\n\nSita,12345\nGanesh,\nTotal,', NONE)
    expect(read.customers).toHaveLength(1)
    expect(read.notes.badPhone).toEqual([4, 5, 6])
  })

  it('takes a repeated number once and leaves numbers already in the list unchanged', () => {
    const read = readCustomerFile('Name,Mobile\nA,9876543210\nA again,+919876543210\nB,9822012345', {
      ...NONE,
      existingPhones: ['+919822012345'],
    })
    expect(read.customers.map((c) => c.name)).toEqual(['A'])
    expect(read.notes.repeated).toBe(1)
    expect(read.notes.inList).toBe(1)
  })

  it('uses the number when there is no name, and cuts long names', () => {
    const read = readCustomerFile(`Name,Mobile\n,9876543210\n${'a'.repeat(120)},9822012345`, NONE)
    expect(read.customers[0].name).toBe('+919876543210')
    expect(read.customers[1].name).toHaveLength(80)
  })

  it('matches groups the shop has (letter case aside) and counts new ones once', () => {
    const read = readCustomerFile('Name,Mobile,Group\nA,9876543210,wholesale\nB,9822012345,  Farmers \nC,9970011111,FARMERS', {
      ...NONE,
      existingGroups: ['Wholesale'],
    })
    expect(read.customers.map((c) => c.group)).toEqual(['Wholesale', 'Farmers', 'Farmers'])
    expect(read.newGroups).toEqual(['Farmers'])
  })

  it('adds customers with too long a group or a wrong birthday without them, and says so', () => {
    const long = 'क'.repeat(CUSTOMER_GROUP_MAX + 1)
    const text = `Name,Mobile,Group,Birthday day,Birthday month\nA,9876543210,${long},31,2\nB,9822012345,,29,2\nC,9970011111,,7,`
    const read = readCustomerFile(text, NONE)
    expect(read.customers.map((c) => [c.name, c.group, c.birthdayDay, c.birthdayMonth])).toEqual([
      ['A', '', undefined, undefined],
      ['B', '', '29', '2'],
      ['C', '', undefined, undefined],
    ])
    expect(read.notes.longGroup).toBe(1)
    expect(read.notes.badBirthday).toBe(2)
    expect(read.newGroups).toEqual([])
  })

  it('takes only as many customers as the list has room for', () => {
    const read = readCustomerFile('A,9876543210\nB,9822012345\nC,9970011111', { ...NONE, room: 2 })
    expect(read.customers.map((c) => c.name)).toEqual(['A', 'B'])
    expect(read.notes.cut).toBe(1)
    expect(readCustomerFile('A,9876543210', { ...NONE, room: 0 }).notes.cut).toBe(1)
  })

  it('finds nothing in an empty file or a file without numbers', () => {
    expect(readCustomerFile('', NONE).customers).toEqual([])
    expect(readCustomerFile('Name,Mobile\n', NONE).customers).toEqual([])
    expect(readCustomerFile('hello world', NONE).notes.badPhone).toEqual([1])
  })

  it('tells a real Excel file from CSV text', () => {
    expect(looksLikeSpreadsheetFile('list.xlsx', 'anything')).toBe(true)
    expect(looksLikeSpreadsheetFile('list.XLS', 'anything')).toBe(true)
    expect(looksLikeSpreadsheetFile('list.csv', 'PK\u0003\u0004…')).toBe(true)
    expect(looksLikeSpreadsheetFile('list.csv', 'a\u0000b')).toBe(true)
    expect(looksLikeSpreadsheetFile('list.csv', 'Name,Mobile\nA,9876543210')).toBe(false)
  })
})

describe('the download', () => {
  const row = (over: Partial<FileCustomerRow> = {}): FileCustomerRow => ({
    name: 'रमेश',
    phone_e164: '+919876543210',
    customer_group: 'घाऊक',
    birthday_day: 5,
    birthday_month: 11,
    last_visit_on: null,
    opted_out_at: null,
    opt_in_source: 'in_person',
    opt_in_at: '2026-12-14T20:00:00Z',
    ...over,
  })
  const words = { yes: 'हो', no: 'नाही', source: (s: string) => `src:${s}`, day: (iso: string) => iso.slice(0, 10) }

  it('writes Indian numbers so spreadsheets keep them as text, and others as saved', () => {
    expect(filePhone('+919876543210')).toBe('98765 43210')
    expect(filePhone('+447911123456')).toBe('+447911123456')
  })

  it('writes one row per customer in the column order, with the owner’s words', () => {
    expect(customerFileRows([row(), row({ name: null, customer_group: null, birthday_day: null, birthday_month: null, opted_out_at: '2026-12-15T00:00:00Z' })], words)).toEqual([
      ['रमेश', '98765 43210', 'घाऊक', 5, 11, null, 'हो', 'src:in_person', '2026-12-14'],
      ['98765 43210', '98765 43210', null, null, null, null, 'नाही', 'src:in_person', '2026-12-14'],
    ])
    // Competitor features stage 28 added the last visit after the birthday.
    expect(FILE_COLUMNS).toHaveLength(9)
  })

  it('guards cells that could run as formulas in a spreadsheet', () => {
    const csv = toCsv(['Name'], [['=HYPERLINK("x")'], ['+447911123456'], ['@cmd']])
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
    expect(csv).toContain("'+447911123456")
    expect(csv).toContain("'@cmd")
    expect(csv.startsWith('﻿')).toBe(true)
  })

  it('reads its own download back as the same customers', () => {
    const header = FILE_COLUMNS.map((c) => colWord('hi', c))
    const text = toCsv(
      header,
      customerFileRows(
        [row({ last_visit_on: '2026-12-01' }), row({ phone_e164: '+919822012345', name: 'सीता', customer_group: null, birthday_day: null, birthday_month: null })],
        words,
      ),
    )
    expect(readCustomerFile(text, { ...NONE, todayKey: '2026-12-16' }).customers).toEqual([
      { row: 2, name: 'रमेश', phone: '+919876543210', group: 'घाऊक', birthdayDay: '5', birthdayMonth: '11', lastVisit: '2026-12-01' },
      { row: 3, name: 'सीता', phone: '+919822012345', group: '' },
    ])
  })

  it('is made only for the signed-in owner, never kept, and logs nothing about the customers', () => {
    const route = readFileSync('app/dashboard/customers/file/download/route.ts', 'utf8')
    expect(route).toContain('getCurrentUser()')
    expect(route).toContain(".eq('owner_id', user.id)")
    expect(route).toContain("allowRequest('customers_export')")
    expect(route).toContain("'Cache-Control': 'no-store'")
    expect(route).toContain("'X-Content-Type-Options': 'nosniff'")
    expect(route).not.toMatch(/\.upload\(|storage\.from/)
    // Stage 31 added the crops query: still only error codes are logged.
    expect(route.match(/log\.\w+\(/g)).toEqual(['log.error(', 'log.error('])
    expect(route).toContain("log.error('[customers] download', error.code)")
    expect(route).toContain("log.error('[customers] download crops', crops.error.code)")
  })
})

describe('saving customers from a file', () => {
  const customer = { name: 'Ramesh', phone: '9876543210', group: '', birthdayMonth: '', birthdayDay: '' }

  it('needs the consent tick, how they agreed and at most one batch of real numbers', () => {
    expect(contactImportSchema.safeParse({ customers: [customer], optInSource: 'in_person', consent: true }).success).toBe(true)
    expect(contactImportSchema.safeParse({ customers: [customer], optInSource: 'in_person', consent: false }).success).toBe(false)
    expect(contactImportSchema.safeParse({ customers: [customer], optInSource: 'bought_list', consent: true }).success).toBe(false)
    expect(contactImportSchema.safeParse({ customers: [], optInSource: 'in_person', consent: true }).success).toBe(false)
    const many = Array.from({ length: CUSTOMER_BATCH_MAX + 1 }, (_, i) => ({ ...customer, phone: `98765${String(i).padStart(5, '0')}` }))
    expect(contactImportSchema.safeParse({ customers: many, optInSource: 'in_person', consent: true }).success).toBe(false)
    expect(contactImportSchema.safeParse({ customers: [{ ...customer, phone: '12345' }], optInSource: 'in_person', consent: true }).success).toBe(false)
  })

  it('checks the group and the birthday the same way as one customer', () => {
    const parse = (over: object) => contactImportSchema.safeParse({ customers: [{ ...customer, ...over }], optInSource: 'paper', consent: true }).success
    expect(parse({ group: 'घाऊक' })).toBe(true)
    expect(parse({ group: 'क'.repeat(CUSTOMER_GROUP_MAX + 1) })).toBe(false)
    expect(parse({ birthdayMonth: '2', birthdayDay: '29' })).toBe(true)
    expect(parse({ birthdayMonth: '2', birthdayDay: '31' })).toBe(false)
    expect(parse({ birthdayMonth: '2', birthdayDay: '' })).toBe(false)
  })

  it('never accepts an owner, a business or an opt-out from the browser', () => {
    const parsed = contactImportSchema.parse({
      customers: [{ ...customer, owner_id: 'x', opted_out_at: 'now' }],
      optInSource: 'in_person',
      consent: true,
      owner_id: 'x',
      business_id: 'y',
    })
    expect(Object.keys(parsed).sort()).toEqual(['consent', 'customers', 'optInSource'])
    expect(Object.keys(parsed.customers[0]).sort()).toEqual(['birthdayDay', 'birthdayMonth', 'group', 'name', 'phone'])
  })

  it('adds only new customers of the owner’s own shop, never changing customers already in the list', () => {
    const service = readFileSync('lib/services/publishing.ts', 'utf8')
    const body = service.slice(service.indexOf('export async function importWhatsAppContacts'), service.indexOf('export async function updateWhatsAppContact'))
    expect(body).toContain('await ownerContext()')
    expect(body.match(/\.eq\('owner_id', ctx\.user\.id\)/g)?.length).toBe(2)
    expect(body).toContain('owner_id: ctx.user.id')
    expect(body).toContain('business_id: ctx.business.id')
    expect(body).toContain('ignoreDuplicates: true')
    expect(body).toContain('CUSTOMER_LIST_MAX')
    expect(body).not.toMatch(/opted_out_at|\.update\(|\.delete\(/)
    const actions = readFileSync('app/dashboard/accounts/actions.ts', 'utf8')
    expect(actions).toContain('contactImportSchema.safeParse(input)')
    expect(actions).toContain("allowRequest('customers_import')")
  })

  it('has its own rate limits, room for a 500-customer file in batches', () => {
    expect(RATE_LIMITS.customers_import.limit * CUSTOMER_BATCH_MAX).toBeGreaterThanOrEqual(CUSTOMER_LIST_MAX)
    expect(RATE_LIMITS.customers_import.windowSeconds).toBeGreaterThan(0)
    expect(RATE_LIMITS.customers_export.limit).toBeGreaterThan(0)
    expect(CUSTOMER_FILE_MAX_KB).toBeGreaterThanOrEqual(100)
  })
})

describe('what it never does', () => {
  const sources = [
    'lib/customers/customer-file.ts',
    'components/customers/customer-file-import.tsx',
    'app/dashboard/customers/file/page.tsx',
    'app/dashboard/customers/file/download/route.ts',
  ].map((path) => [path, readFileSync(path, 'utf8')] as const)

  it('uses no AI and no credit', () => {
    for (const [path, source] of sources) expect(source, path).not.toMatch(/services\/ai|generateMarketingContent|withUsage|reserveUsage/)
  })

  it('reads the picked file only on the phone (no upload, no storage)', () => {
    const component = readFileSync('components/customers/customer-file-import.tsx', 'utf8')
    expect(component).toContain('await file.text()')
    expect(component).not.toMatch(/FormData|fetch\(|storage|upload/i)
    expect(component).toContain('importContactsAction({')
  })

  it('never sends the customer list to Synqora', () => {
    expect(INTAKE_KEYS.join(' ')).not.toMatch(/phone|customer_group|contacts/i)
    expect(readFileSync('lib/synqora/intake.ts', 'utf8')).not.toMatch(/whatsapp_contacts|customer-file/)
  })
})

describe('words', () => {
  const keys = Object.keys(en).filter((k) => k.startsWith('customers.file.'))

  it('has every word in Marathi, Hindi and English', () => {
    expect(keys.length).toBeGreaterThanOrEqual(45)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], `mr ${key}`).toBeTruthy()
      expect(hi[key as keyof typeof hi], `hi ${key}`).toBeTruthy()
    }
    for (const column of FILE_COLUMNS) expect(keys).toContain(`customers.file.col.${column}`)
  })

  it('keeps the placeholders in every language', () => {
    for (const key of keys) {
      const want = (en[key as keyof typeof en].match(/\{\w+\}/g) ?? []).sort()
      expect(((mr[key as keyof typeof mr] ?? '').match(/\{\w+\}/g) ?? []).sort(), `mr ${key}`).toEqual(want)
      expect(((hi[key as keyof typeof hi] ?? '').match(/\{\w+\}/g) ?? []).sort(), `hi ${key}`).toEqual(want)
    }
  })

  it('names the real list limit where the server says the list is full', () => {
    for (const lang of ['en', 'mr', 'hi'] as const) expect(LANGS[lang]['customers.file.full'], lang).toContain(String(CUSTOMER_LIST_MAX))
  })

  it('asks the owner to add only customers who agreed, and to keep the file safe', () => {
    expect(mr['customers.file.add.onlyAgreed']).toMatch(/होकार/)
    expect(en['customers.file.add.onlyAgreed']).toContain('agreed')
    expect(en['customers.file.download.private']).toContain('safe')
  })
})
