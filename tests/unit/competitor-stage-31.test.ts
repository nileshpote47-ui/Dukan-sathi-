import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { toCsv } from '@/lib/analytics/csv'
import { CROP_FILE_ALIASES, CROP_KINDS, CROPS_PER_CUSTOMER_MAX, isCropKind } from '@/lib/config/crops'
import { CUSTOMER_LIST_MAX } from '@/lib/config/customers'
import { cropNamesForFile } from '@/lib/customers/crop-names'
import {
  CROP_COLUMN,
  cropCell,
  cropNameLookup,
  cropsFromFile,
  customerFileRows,
  dayKeyFromFile,
  FILE_COLUMNS,
  fileColumns,
  type FileCustomerRow,
  type FileReadOptions,
  headerColumn,
  HEADER_NAMES,
  readCustomerFile,
  tidyCropName,
} from '@/lib/customers/customer-file'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { contactImportSchema } from '@/lib/validation/publishing'

/*
 * Competitor features, stage 31 (owner's choice "पिकं CSV फाइलमध्ये", 2026-12-16): farm shops and shops that noted
 * crops (stage 29) get a crops column in the customer file (stage 22), and customers new to the list bring their crops
 * from a file. Crop names are matched only by the app's own words (or a few common names), never guessed.
 */

const TODAY = '2026-12-16'
const LANGS = { en, mr, hi } as const
/** A word of one language ('' when missing, which the tests would catch). */
const word = (lang: keyof typeof LANGS, key: string): string => (LANGS[lang] as Record<string, string | undefined>)[key] ?? ''
const NAMES = cropNamesForFile()
const LOOKUP = cropNameLookup(NAMES)
const OPTIONS: FileReadOptions = { existingPhones: [], existingGroups: [], room: CUSTOMER_LIST_MAX, todayKey: TODAY, cropNames: NAMES }
const read = (path: string) => readFileSync(path, 'utf8')

const row = (over: Partial<FileCustomerRow> = {}): FileCustomerRow => ({
  name: 'रमेश',
  phone_e164: '+919876543210',
  customer_group: null,
  birthday_day: null,
  birthday_month: null,
  last_visit_on: null,
  opted_out_at: null,
  opt_in_source: 'in_person',
  opt_in_at: '2026-12-14T10:00:00Z',
  ...over,
})
const words = (lang: keyof typeof LANGS) => ({
  yes: word(lang, 'customers.file.yes'),
  no: word(lang, 'customers.file.no'),
  source: (s: string) => `src:${s}`,
  day: (iso: string) => iso.slice(0, 10),
  crop: (kind: string) => word(lang, `crops.kind.${kind}`),
})

describe('the crops column', () => {
  it('comes after the last visit, only for shops that note crops', () => {
    expect(fileColumns(false)).toEqual([...FILE_COLUMNS])
    const withCrops = fileColumns(true)
    expect(withCrops).toHaveLength(FILE_COLUMNS.length + 1)
    expect(withCrops[withCrops.indexOf('lastVisit') + 1]).toBe(CROP_COLUMN)
  })

  it('is named in every language and read back by that name', () => {
    for (const lang of ['en', 'mr', 'hi'] as const) {
      const name = word(lang, 'customers.file.col.crops')
      expect(name, lang).toBeTruthy()
      expect(headerColumn(name), lang).toBe('crops')
      expect(HEADER_NAMES.crops.map((n) => n.toLocaleLowerCase('en'))).toContain(name.toLocaleLowerCase('en'))
    }
    expect(headerColumn('Crop & sowing date')).toBe('crops')
    expect(headerColumn('पीक')).toBe('crops')
    // The other columns are still found as before.
    expect(headerColumn(word('mr', 'customers.file.col.lastVisit'))).toBe('lastVisit')
    expect(headerColumn(word('hi', 'customers.file.col.lastVisit'))).toBe('lastVisit')
    expect(headerColumn(word('mr', 'customers.file.col.name'))).toBe('name')
  })

  it('writes one cell per customer, oldest sowing first, in the owner’s words', () => {
    const crops = [
      { crop: 'soybean', sown_on: '2026-07-01' },
      { crop: 'cotton', sown_on: '2026-06-15' },
    ]
    expect(cropCell(crops, words('mr').crop)).toBe('कापूस 2026-06-15; सोयाबीन 2026-07-01')
    expect(cropCell([], words('mr').crop)).toBeNull()
    expect(cropCell(undefined, words('mr').crop)).toBeNull()
    const rows = customerFileRows([row({ crops })], words('mr'), true)
    expect(rows[0]).toHaveLength(fileColumns(true).length)
    expect(rows[0][fileColumns(true).indexOf(CROP_COLUMN)]).toBe('कापूस 2026-06-15; सोयाबीन 2026-07-01')
    // Without the column the row is as before (stage 22).
    expect(customerFileRows([row({ crops })], words('mr'))[0]).toHaveLength(FILE_COLUMNS.length)
  })
})

describe('crop names', () => {
  it('knows every crop word of every language, each for one crop only', () => {
    for (const lang of ['en', 'mr', 'hi'] as const) {
      for (const kind of CROP_KINDS) {
        const name = word(lang, `crops.kind.${kind}`)
        expect(name, `${lang} ${kind}`).toBeTruthy()
        expect(LOOKUP.get(tidyCropName(name)), `${lang} ${kind}`).toBe(kind)
      }
    }
    for (const kind of CROP_KINDS) expect(LOOKUP.get(kind)).toBe(kind)
  })

  it('knows a few common other names, each a real crop', () => {
    for (const [name, kind] of Object.entries(CROP_FILE_ALIASES)) {
      expect(isCropKind(kind), name).toBe(true)
      expect(LOOKUP.get(tidyCropName(name)), name).toBe(kind)
    }
    expect(LOOKUP.get(tidyCropName('Soyabean'))).toBe('soybean')
    expect(LOOKUP.get(tidyCropName('तुअर'))).toBe('tur')
    expect(LOOKUP.get(tidyCropName('अरहर (तुअर)'))).toBe('tur')
    expect(LOOKUP.get(tidyCropName('संत्री मोसंबी'))).toBe('citrus')
  })

  it('never guesses an unknown name', () => {
    expect(LOOKUP.get(tidyCropName('Apple'))).toBeUndefined()
    expect(LOOKUP.get(tidyCropName('कापू'))).toBeUndefined()
    expect(cropNameLookup({ junk: 'notacrop' as never }).get('junk')).toBeUndefined()
  })
})

describe('reading a crops cell', () => {
  it('reads days as written in the file or in a spreadsheet', () => {
    expect(dayKeyFromFile('2026-6-5')).toBe('2026-06-05')
    expect(dayKeyFromFile('15/06/2026')).toBe('2026-06-15')
    expect(dayKeyFromFile('15.6.2026')).toBe('2026-06-15')
    expect(dayKeyFromFile('June 15')).toBeNull()
  })

  it('reads crops with their day, in any of the three languages', () => {
    expect(cropsFromFile('कापूस 2026-06-15; सोयाबीन 01-07-2026', LOOKUP, TODAY)).toEqual({
      crops: [
        { crop: 'cotton', sownOn: '2026-06-15' },
        { crop: 'soybean', sownOn: '2026-07-01' },
      ],
      bad: 0,
    })
    expect(cropsFromFile('Cotton 2026-06-15, Wheat: 2026-11-20', LOOKUP, TODAY).crops.map((c) => c.crop)).toEqual(['cotton', 'wheat'])
    expect(cropsFromFile('अरहर (तुअर) 2026-06-20 | गन्ना 2025-10-01', LOOKUP, TODAY).crops.map((c) => c.crop)).toEqual(['tur', 'sugarcane'])
  })

  it('leaves out unknown crops, missing or wrong days, and days after today or before 2020', () => {
    const result = cropsFromFile('Apple 2026-06-15; कापूस; कापूस 2026-02-30; कापूस 2026-12-17; कापूस 2019-12-31; ऊस 2026-12-16', LOOKUP, TODAY)
    expect(result.crops).toEqual([{ crop: 'sugarcane', sownOn: '2026-12-16' }])
    expect(result.bad).toBe(5)
  })

  it('keeps the same crop on the same day once and at most the crop limit per customer', () => {
    const many = ['कापूस 2026-06-15', 'कापूस 2026-06-15', 'गहू 2026-11-01', 'हरभरा 2026-11-02', 'ऊस 2026-01-10', 'कांदा 2026-10-01', 'मका 2026-07-01', 'तूर 2026-06-20']
    const result = cropsFromFile(many.join('; '), LOOKUP, TODAY)
    expect(result.crops).toHaveLength(CROPS_PER_CUSTOMER_MAX)
    expect(result.bad).toBe(2)
  })
})

describe('reading the owner’s file with crops', () => {
  it('reads its own download back with the crops, in every language', () => {
    for (const lang of ['en', 'mr', 'hi'] as const) {
      const header = fileColumns(true).map((c) => word(lang, `customers.file.col.${c}`))
      const text = toCsv(
        header,
        customerFileRows(
          [
            row({ crops: [{ crop: 'tur', sown_on: '2026-06-20' }, { crop: 'citrus', sown_on: '2025-07-01' }] }),
            row({ phone_e164: '+919822012345', name: 'सीता' }),
          ],
          words(lang),
          true,
        ),
      )
      const file = readCustomerFile(text, OPTIONS)
      expect(file.customers[0].crops, lang).toEqual([
        { crop: 'citrus', sownOn: '2025-07-01' },
        { crop: 'tur', sownOn: '2026-06-20' },
      ])
      expect(file.customers[1].crops, lang).toBeUndefined()
      expect(file.notes.badCrop, lang).toBe(0)
    }
  })

  it('takes crops only for customers new to the list, and counts crops it could not read', () => {
    const text = 'नाव,मोबाईल नंबर,पिकं\nरमेश,9876543210,कापूस 2026-06-15\nसीता,9822012345,सफरचंद 2026-06-15; गहू 2026-11-01\n'
    const file = readCustomerFile(text, { ...OPTIONS, existingPhones: ['+919876543210'] })
    expect(file.notes.inList).toBe(1)
    expect(file.customers).toEqual([{ row: 3, name: 'सीता', phone: '+919822012345', group: '', crops: [{ crop: 'wheat', sownOn: '2026-11-01' }] }])
    expect(file.notes.badCrop).toBe(1)
  })

  it('does not read the crops column without the crop words from the server', () => {
    const text = 'Name,Phone,Crops\nRamesh,9876543210,Cotton 2026-06-15\n'
    expect(readCustomerFile(text, { ...OPTIONS, cropNames: undefined }).customers[0].crops).toBeUndefined()
    expect(readCustomerFile(text, OPTIONS).customers[0].crops).toEqual([{ crop: 'cotton', sownOn: '2026-06-15' }])
  })
})

describe('saving crops from a file', () => {
  const customer = { name: 'Ramesh', phone: '9876543210', group: '' }
  const parse = (crops: unknown) => contactImportSchema.safeParse({ customers: [{ ...customer, crops }], optInSource: 'in_person', consent: true })

  it('checks each crop again on the server', () => {
    expect(parse([{ crop: 'cotton', sownOn: '2026-06-15' }]).success).toBe(true)
    expect(parse(undefined).success).toBe(true)
    expect(parse([{ crop: 'apple', sownOn: '2026-06-15' }]).success).toBe(false)
    expect(parse([{ crop: 'cotton', sownOn: '2019-12-31' }]).success).toBe(false)
    expect(parse([{ crop: 'cotton', sownOn: '2999-01-01' }]).success).toBe(false)
    expect(parse([{ crop: 'cotton', sownOn: '2026-06-15' }, { crop: 'cotton', sownOn: '2026-06-15' }]).success).toBe(false)
    const six = ['cotton', 'soybean', 'tur', 'wheat', 'gram', 'onion'].map((crop) => ({ crop, sownOn: '2026-06-15' }))
    expect(parse(six).success).toBe(false)
  })

  it('notes crops only for the customers just added, as the owner’s own rows, logging only error codes', () => {
    const service = read('lib/services/publishing.ts')
    const start = service.indexOf('export async function importWhatsAppContacts')
    const body = service.slice(start, service.indexOf('\n}\n', start))
    expect(body).toContain(".select('id, phone_e164')")
    expect(body).toContain("from('customer_crops').insert(cropRows)")
    expect(body).toContain('owner_id: ctx.user.id, contact_id: row.id')
    expect(body).toContain("log.error('[publishing] import crops', crops.error.code)")
    // Customers already in the list are never touched (stage 22): the upsert still ignores them.
    expect(body).toContain('ignoreDuplicates: true')
  })

  it('downloads crops only for the signed-in owner and only farm shops or shops with crops get the column', () => {
    const route = read('app/dashboard/customers/file/download/route.ts')
    expect(route).toMatch(/from\('customer_crops'\)\s*\.select\('contact_id, crop, sown_on'\)\s*\.eq\('owner_id', user\.id\)/)
    expect(route).toContain('isFarmShop(business.business_category) || (crops.data ?? []).length > 0')
    const page = read('app/dashboard/customers/file/page.tsx')
    expect(page).toContain('cropNames={cropNamesForFile()}')
    expect(read('lib/customers/crop-names.ts')).toContain("import 'server-only'")
    // The browser reads the file without any dictionary.
    expect(read('components/customers/customer-file-import.tsx')).not.toMatch(/i18n\/messages/)
  })

  it('never sends crops anywhere else (not to Synqora) and the rule is written down', () => {
    expect(read('lib/synqora/intake.ts')).not.toMatch(/customer_crops|crops/)
    expect(read('CLAUDE.md')).toContain('competitor features stage 31')
  })
})
