import { BIRTHDAY_UPCOMING_DAYS } from '@/lib/config/customers'
import type { Translate } from '@/lib/i18n'

/*
 * Customers' birthdays (competitor features stage 4). Pure: works on IST day keys ("YYYY-MM-DD"), so the server and
 * the browser agree and it is unit-tested. A birthday is a month and a day only (no year is kept, owner's decision
 * 2026-12-12). 29 February birthdays are remembered on 28 February in other years.
 */

export interface Birthday {
  /** 1–12 */
  month: number
  /** 1–31 */
  day: number
}

/** Days in a month, in a leap year (so 29 February is a real birthday). Same rule as the database check. */
export function maxDayOf(month: number): number {
  return month === 2 ? 29 : [4, 6, 9, 11].includes(month) ? 30 : 31
}

export function isValidBirthday(month: number, day: number): boolean {
  return Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && day >= 1 && day <= maxDayOf(month)
}

/** The saved columns as a birthday, or null when none (or not a real date). */
export function birthdayOf(row: { birthday_month: number | null; birthday_day: number | null }): Birthday | null {
  const { birthday_month: month, birthday_day: day } = row
  return month !== null && day !== null && isValidBirthday(month, day) ? { month, day } : null
}

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/
const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

/** The day of this birthday in `year`: 29 February becomes 28 February when the year has no 29 February. */
function dayKeyIn(year: number, b: Birthday): string {
  const day = b.month === 2 && b.day === 29 && !isLeap(year) ? 28 : b.day
  return `${year}-${String(b.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** True when `dayKey` (IST) is this birthday. */
export function isBirthdayOn(dayKey: string, b: Birthday): boolean {
  const m = DAY_KEY.exec(dayKey)
  return m ? dayKeyIn(Number(m[1]), b) === dayKey : false
}

/** Whole days from `dayKey` to the next time this birthday comes (0 = today), and that day's key. */
export function nextBirthday(dayKey: string, b: Birthday): { date: string; inDays: number } | null {
  const m = DAY_KEY.exec(dayKey)
  if (!m) return null
  const year = Number(m[1])
  const today = Date.UTC(year, Number(m[2]) - 1, Number(m[3]))
  for (const y of [year, year + 1]) {
    const date = dayKeyIn(y, b)
    const [yy, mm, dd] = date.split('-').map(Number)
    const inDays = Math.round((Date.UTC(yy, mm - 1, dd) - today) / 86_400_000)
    if (inDays >= 0) return { date, inDays }
  }
  return null
}

export interface BirthdayCustomer {
  id: string
  name: string
  phone: string
  birthday: Birthday
}

/** Customers (who still want messages) whose birthday is today. */
export function birthdaysToday<T extends BirthdayCustomer>(customers: readonly T[], todayKey: string): T[] {
  return customers.filter((c) => isBirthdayOn(todayKey, c.birthday))
}

/** Birthdays in the next few days (today not included), soonest first, then by name. */
export function upcomingBirthdays<T extends BirthdayCustomer>(
  customers: readonly T[],
  todayKey: string,
  days: number = BIRTHDAY_UPCOMING_DAYS,
): { customer: T; date: string; inDays: number }[] {
  return customers
    .map((customer) => ({ customer, next: nextBirthday(todayKey, customer.birthday) }))
    .filter((x): x is { customer: T; next: { date: string; inDays: number } } => x.next !== null && x.next.inDays >= 1 && x.next.inDays <= days)
    .map(({ customer, next }) => ({ customer, date: next.date, inDays: next.inDays }))
    .sort((a, b) => a.inDays - b.inDays || a.customer.name.localeCompare(b.customer.name))
}

/** "15 August" in the owner's language (no year: none is kept). */
export function formatBirthday(b: Birthday, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, b.month - 1, b.day)))
}

/** Month names for the birthday picker, in the owner's language. */
export function monthNames(locale: string): string[] {
  const format = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })
  return Array.from({ length: 12 }, (_, i) => format.format(new Date(Date.UTC(2000, i, 1))))
}

/**
 * The ready birthday wish, in the shop's post language: an owner-approved line with the customer's name and the
 * shop's name. A wish only: no offer, no price, and no stop line (owner's decision 2026-12-12).
 */
export function birthdayWish(t: Translate, customerName: string | null, shopName: string): string {
  const name = (customerName ?? '').replace(/\s+/g, ' ').trim()
  const shop = shopName.replace(/\s+/g, ' ').trim()
  // A customer saved without a name is listed under their number; a number is not a name to greet.
  return name && !/^[+\d\s()-]+$/.test(name) ? t('customers.bday.message', { name, shop }) : t('customers.bday.messageNoName', { shop })
}
