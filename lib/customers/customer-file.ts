import { isValidBirthday } from '@/lib/customers/birthdays'
import { cleanGroupName, isGroupNameValid, matchGroup } from '@/lib/customers/groups'
import { visitDayFromFile } from '@/lib/customers/visits'
import { istDateKey } from '@/lib/utils/datetime'
import { normalizePhone } from '@/lib/validation/publishing'

/*
 * Customer list file (competitor features stage 22, owner's choice "ग्राहक यादी CSV", 2026-12-15). Pure, used on the
 * server (the download) and in the owner's browser (reading a file the owner picked); unit-tested.
 *
 * - The download: one row per customer with the owner's own words (name, number, group, birthday, last visit — stage
 *   28 — whether they still want messages, how they agreed, the day they were added). Indian numbers are written as "98765 43210" so Excel
 *   and Google Sheets keep them as text; the CSV writer guards cells that could run as formulas.
 * - Reading a file: a CSV from Excel ("CSV UTF-8"), Google Sheets or the download itself — commas, semicolons or tabs,
 *   quoted cells, with or without the column names in English, Marathi or Hindi. Only customers with a real mobile
 *   number are kept; a missing name becomes the number (as when picking from the phone); repeated numbers, numbers
 *   already in the list and customers marked "नाही" (no messages) are left out and counted for the owner. Nothing here
 *   is saved: the owner checks the list, says how the customers agreed and ticks once.
 * - Crops (stage 31) were removed in the feature cleanup (owner's yes, 2026-12-17).
 */

/** The download's columns, in order (words `customers.file.col.*`). */
export const FILE_COLUMNS = ['name', 'phone', 'group', 'bdayDay', 'bdayMonth', 'lastVisit', 'wants', 'source', 'added'] as const
export type FileColumn = (typeof FILE_COLUMNS)[number]

/** Columns read back from a file (how they agreed and the day added are never taken from a file). */
type ReadColumn = Exclude<FileColumn, 'source' | 'added'>

/*
 * Column names recognised when reading a file: the download's own names in the three languages (a unit test keeps
 * them in step with `customers.file.col.*`) and common names people type. Compared after tidying (lower case, single
 * spaces, no ":", "?" or "*" at the end).
 */
export const HEADER_NAMES: Record<ReadColumn, readonly string[]> = {
  name: ['name', 'customer', 'customer name', 'full name', 'नाव', 'ग्राहक', 'ग्राहकाचे नाव', 'नाम', 'ग्राहक का नाम'],
  phone: [
    'phone', 'mobile', 'mobile number', 'mobile no', 'mobile no.', 'phone number', 'number', 'whatsapp', 'whatsapp number', 'contact',
    'मोबाईल नंबर', 'मोबाईल', 'मोबाइल नंबर', 'मोबाइल', 'फोन', 'फोन नंबर', 'नंबर', 'व्हॉट्सअॅप नंबर', 'मोबाइल नम्बर', 'फ़ोन', 'फ़ोन नंबर', 'नम्बर',
  ],
  group: ['group', 'customer group', 'गट', 'ग्राहक गट', 'समूह', 'ग्राहक समूह'],
  bdayDay: ['birthday day', 'birthday (day)', 'वाढदिवस दिवस', 'वाढदिवस (दिवस)', 'जन्मदिन दिन', 'जन्मदिन (दिन)'],
  bdayMonth: ['birthday month', 'birthday (month)', 'वाढदिवस महिना', 'वाढदिवस (महिना)', 'जन्मदिन महीना', 'जन्मदिन (महीना)'],
  lastVisit: ['last visit', 'last visited', 'last visit date', 'last came', 'शेवटची भेट', 'शेवटची भेट तारीख', 'पिछली बार आए', 'आखिरी बार आए', 'आख़िरी बार आए'],
  wants: ['wants messages', 'wants messages?', 'messages', 'मेसेज हवेत', 'मेसेज हवेत?', 'मैसेज चाहिए', 'मैसेज चाहिए?'],
}

/** "No" in the wants-messages column (the download writes the owner's own word). */
const NO_WORDS = ['no', 'n', 'false', '0', 'stop', 'नाही', 'नको', 'नहीं', 'नही', 'ना']

const tidyHeader = (cell: string) =>
  cell
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[:?*]+$/, '')
    .trim()
    .toLocaleLowerCase('en')

const HEADER_LOOKUP = new Map<string, ReadColumn>(
  (Object.entries(HEADER_NAMES) as [ReadColumn, readonly string[]][]).flatMap(([column, names]) =>
    names.map((name) => [tidyHeader(name), column] as [string, ReadColumn]),
  ),
)

/** Which column a header cell names, if any: exact names first, then names that contain a known word. */
export function headerColumn(cell: string): ReadColumn | null {
  const header = tidyHeader(cell)
  if (!header) return null
  const exact = HEADER_LOOKUP.get(header)
  if (exact) return exact
  if (/birthday|वाढदिवस|जन्मदिन/.test(header)) return /month|महिना|महीना/.test(header) ? 'bdayMonth' : /day|दिवस|दिन/.test(header) ? 'bdayDay' : null
  if (/visit|भेट|विज़िट|विजिट|बार आए/.test(header)) return 'lastVisit'
  if (/group|गट|समूह/.test(header)) return 'group'
  if (/phone|mob|number|whatsapp|मोबा|फोन|फ़ोन|नंबर|नम्बर/.test(header)) return 'phone'
  if (/name|नाव|नाम/.test(header)) return 'name'
  return null
}

// ---------------------------------------------------------------------------------------------------------------
// Writing (the download)
// ---------------------------------------------------------------------------------------------------------------

/** A saved customer as the download reads it (whatsapp_contacts). */
export interface FileCustomerRow {
  name: string | null
  phone_e164: string
  customer_group: string | null
  birthday_day: number | null
  birthday_month: number | null
  /** Competitor features stage 28: "YYYY-MM-DD" or null. */
  last_visit_on: string | null
  opted_out_at: string | null
  opt_in_source: string
  opt_in_at: string
}

/** Indian mobiles as "98765 43210" (kept as text by spreadsheets, read back as +91…); other numbers as saved. */
export function filePhone(e164: string): string {
  return /^\+91[6-9]\d{9}$/.test(e164) ? `${e164.slice(3, 8)} ${e164.slice(8)}` : e164
}

export interface FileWords {
  yes: string
  no: string
  /** How the customer agreed, in the owner's words. */
  source: (source: string) => string
  /** The India-time day the customer was added ("YYYY-MM-DD", read as a date by spreadsheets). */
  day: (iso: string) => string
}

/** The download's rows, one per customer, in `FILE_COLUMNS` order. */
export function customerFileRows(rows: readonly FileCustomerRow[], words: FileWords): (string | number | null)[][] {
  return rows.map((row) => [
    row.name?.trim() || filePhone(row.phone_e164),
    filePhone(row.phone_e164),
    row.customer_group,
    row.birthday_day,
    row.birthday_month,
    row.last_visit_on,
    row.opted_out_at ? words.no : words.yes,
    words.source(row.opt_in_source),
    words.day(row.opt_in_at),
  ])
}

// ---------------------------------------------------------------------------------------------------------------
// Reading a file the owner picked
// ---------------------------------------------------------------------------------------------------------------

/** The separator of the first line: comma, semicolon (Excel in some countries) or tab, outside quotes. */
export function csvDelimiter(text: string): ',' | ';' | '\t' {
  const counts = { ',': 0, ';': 0, '\t': 0 }
  let quoted = false
  for (const ch of text) {
    if (ch === '"') quoted = !quoted
    else if (!quoted && (ch === '\n' || ch === '\r')) break
    else if (!quoted && ch in counts) counts[ch as keyof typeof counts] += 1
  }
  const best = (Object.entries(counts) as [',' | ';' | '\t', number][]).sort((a, b) => b[1] - a[1])[0]
  return best[1] > 0 ? best[0] : ','
}

/** RFC 4180 records (quoted cells may hold separators, quotes as "" and line breaks), one per spreadsheet row. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^﻿/, '')
  const delimiter = csvDelimiter(text)
  const records: string[][] = []
  let record: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"' && cell.trim() === '') {
      cell = ''
      quoted = true
    } else if (ch === delimiter) {
      record.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1
      record.push(cell)
      records.push(record)
      record = []
      cell = ''
    } else cell += ch
  }
  if (cell !== '' || record.length > 0) {
    record.push(cell)
    records.push(record)
  }
  return records
}

/** A cell as the owner wrote it: spaces tidied, and the ' a spreadsheet guard put in front removed. */
const cellText = (value: string | undefined) => (value ?? '').replace(/\s+/g, ' ').trim().replace(/^'/, '').trim()

export interface FileCustomer {
  /** The row in the file (1 = the first line), shown when something is wrong. */
  row: number
  name: string
  /** +91… */
  phone: string
  /** The shop's spelling of an existing group, a new group, or '' for none. */
  group: string
  birthdayMonth?: string
  birthdayDay?: string
  /** Competitor features stage 28: the last visit, "YYYY-MM-DD". */
  lastVisit?: string
}

export interface FileNotes {
  /** Rows without a real mobile number (their row numbers). */
  badPhone: number[]
  /** Numbers that were in the file more than once (kept once). */
  repeated: number
  /** Numbers already in "माझे ग्राहक" (never changed). */
  inList: number
  /** Customers marked "no" in the wants-messages column (never added as agreeing). */
  saidNo: number
  /** Group names longer than the database allows (the customer is added without a group). */
  longGroup: number
  /** Birthdays that are not a real day and month (the customer is added without one). */
  badBirthday: number
  /** Last visits that are not a real day until today (the customer is added without one). */
  badVisit: number
  /** Customers past the room left in the list (not taken). */
  cut: number
}

export interface FileRead {
  customers: FileCustomer[]
  notes: FileNotes
  /** Groups in the file that the shop does not have yet. */
  newGroups: string[]
}

export interface FileReadOptions {
  /** The numbers already in the shop's list (+91…). */
  existingPhones: readonly string[]
  /** The shop's groups. */
  existingGroups: readonly string[]
  /** How many more customers the list can take. */
  room: number
  /** Today, India time ("YYYY-MM-DD"): a last visit after it is not read. Defaults to now. */
  todayKey?: string
}

/** A day written in a file: "YYYY-MM-DD" (also without leading zeros) or the day first ("15-06-2026", "15/6/2026"). */
export function dayKeyFromFile(value: string): string | null {
  const text = value.trim()
  const yearFirst = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text)
  const dayFirst = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(text)
  if (yearFirst) return `${yearFirst[1]}-${yearFirst[2].padStart(2, '0')}-${yearFirst[3].padStart(2, '0')}`
  if (dayFirst) return `${dayFirst[3]}-${dayFirst[2].padStart(2, '0')}-${dayFirst[1].padStart(2, '0')}`
  return null
}

type ColumnMap = Partial<Record<ReadColumn, number>>

const phoneCount = (records: readonly string[][], column: number) =>
  records.reduce((n, record) => n + (normalizePhone(cellText(record[column])) ? 1 : 0), 0)
/** Text with letters (a name), not a serial number or an amount. */
const hasLetters = (value: string) => /\p{L}/u.test(value)

/** The column names in the first line, or null when the file starts straight with customers. */
function headerColumns(records: readonly string[][]): ColumnMap | null {
  const first = records[0] ?? []
  if (first.some((cell) => normalizePhone(cellText(cell)))) return null
  const map: ColumnMap = {}
  const phones: number[] = []
  first.forEach((cell, index) => {
    const column = headerColumn(cell)
    if (column === 'phone') phones.push(index)
    else if (column && map[column] === undefined) map[column] = index
  })
  if (phones.length === 0 && map.name === undefined) return null
  // Several number-like columns (e.g. "Phone 1 - Label", "Phone 1 - Value"): the one with the most real numbers.
  if (phones.length > 0) map.phone = phones.reduce((best, index) => (phoneCount(records, index) > phoneCount(records, best) ? index : best), phones[0])
  return map
}

/** Without column names: the number is the column with the most real numbers, the name the first one with words. */
function guessColumns(records: readonly string[][]): ColumnMap {
  const width = Math.max(0, ...records.map((r) => r.length))
  let phone = 0
  for (let i = 1; i < width; i += 1) if (phoneCount(records, i) > phoneCount(records, phone)) phone = i
  let name: number | undefined
  for (let i = 0; i < width && name === undefined; i += 1) if (i !== phone && records.some((r) => hasLetters(cellText(r[i])))) name = i
  return { phone, name }
}

const dayOrMonth = (value: string) => (/^\d{1,2}$/.test(value) ? String(Number(value)) : null)

/** The customers in a CSV file the owner picked, ready to check before anything is saved. */
export function readCustomerFile(text: string, options: FileReadOptions): FileRead {
  // Blank rows are skipped but still counted, so row numbers match the spreadsheet.
  const lines = parseCsv(text)
    .map((cells, index) => ({ cells, row: index + 1 }))
    .filter((line) => line.cells.some((cell) => cell.trim() !== ''))
  const records = lines.map((line) => line.cells)
  const header = headerColumns(records)
  const columns = header ?? guessColumns(records)
  const start = header ? 1 : 0
  const existing = new Set(options.existingPhones)
  const seen = new Set<string>()
  const groups = [...options.existingGroups]
  const notes: FileNotes = { badPhone: [], repeated: 0, inList: 0, saidNo: 0, longGroup: 0, badBirthday: 0, badVisit: 0, cut: 0 }
  const today = options.todayKey ?? istDateKey(new Date())
  const customers: FileCustomer[] = []
  const at = (record: readonly string[], column: ReadColumn) => (columns[column] === undefined ? '' : cellText(record[columns[column]!]))

  lines.slice(start).forEach(({ cells: record, row }) => {
    const phone = columns.phone === undefined ? null : normalizePhone(at(record, 'phone'))
    if (!phone) {
      notes.badPhone.push(row)
      return
    }
    if (seen.has(phone)) {
      notes.repeated += 1
      return
    }
    seen.add(phone)
    if (existing.has(phone)) {
      notes.inList += 1
      return
    }
    if (NO_WORDS.includes(at(record, 'wants').toLocaleLowerCase('en'))) {
      notes.saidNo += 1
      return
    }
    if (customers.length >= Math.max(0, options.room)) {
      notes.cut += 1
      return
    }
    const customer: FileCustomer = { row, name: at(record, 'name').slice(0, 80).trim() || phone, phone, group: '' }
    const rawGroup = cleanGroupName(at(record, 'group'))
    if (rawGroup && !isGroupNameValid(rawGroup)) notes.longGroup += 1
    else if (rawGroup) {
      customer.group = matchGroup(rawGroup, groups)
      if (!groups.includes(customer.group)) groups.push(customer.group)
    }
    const day = at(record, 'bdayDay')
    const month = at(record, 'bdayMonth')
    if (day || month) {
      const d = dayOrMonth(day)
      const m = dayOrMonth(month)
      if (d && m && isValidBirthday(Number(m), Number(d))) {
        customer.birthdayDay = d
        customer.birthdayMonth = m
      } else notes.badBirthday += 1
    }
    const visit = at(record, 'lastVisit')
    if (visit) {
      const day = visitDayFromFile(visit, today)
      if (day) customer.lastVisit = day
      else notes.badVisit += 1
    }
    customers.push(customer)
  })

  const newGroups = groups.slice(options.existingGroups.length)
  return { customers, notes, newGroups }
}

/** True when the file is a real Excel/OpenDocument file (a zip) rather than CSV text. */
export function looksLikeSpreadsheetFile(name: string, text: string): boolean {
  return /\.(xlsx|xlsm|xls|ods|numbers)$/i.test(name) || text.startsWith('PK') || text.includes('\u0000')
}
