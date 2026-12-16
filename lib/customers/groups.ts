import { CUSTOMER_GROUP_MAX } from '@/lib/config/customers'

/*
 * Customer groups (competitor features stage 21, owner's choice 2026-12-15). Pure: the owner's own group words are
 * tidied the same way the database checks them (no space at either end, single spaces), matched to a group the shop
 * already has regardless of letter case ("wholesale" = "Wholesale"), counted for the chips, and used to show one
 * group of customers at a time. Nothing here is saved or sent.
 */

/** Spaces tidied (the database refuses anything else); '' = no group. */
export function cleanGroupName(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}

/** True when the tidied name fits the database check. */
export function isGroupNameValid(value: string): boolean {
  const name = cleanGroupName(value)
  return name.length > 0 && [...name].length <= CUSTOMER_GROUP_MAX
}

const fold = (name: string) => cleanGroupName(name).toLocaleLowerCase('en')

/** Same group, letter case and extra spaces aside. */
export function sameGroup(a: string | null | undefined, b: string | null | undefined): boolean {
  return Boolean(a && b) && fold(a!) === fold(b!)
}

/** The shop's own spelling when the group already exists, else the tidied new name ('' stays no group). */
export function matchGroup(name: string, existing: readonly string[]): string {
  const clean = cleanGroupName(name)
  if (!clean) return ''
  return existing.find((group) => sameGroup(group, clean)) ?? clean
}

export interface GroupCount {
  name: string
  count: number
}

/** The shop's groups with how many customers each has, in alphabetical order (the owner's language first). */
export function groupCounts(customers: readonly { group?: string | null }[], locale = 'mr'): GroupCount[] {
  const counts = new Map<string, number>()
  for (const customer of customers) {
    const name = cleanGroupName(customer.group)
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, locale))
}

/**
 * Which customers a list shows: everyone, those without a group, one group, or (competitor features stage 28) those
 * who have not come for CUSTOMER_AWAY_DAYS days (`away`, worked out on the server from the noted last visit).
 */
export type GroupFilter = { kind: 'all' } | { kind: 'none' } | { kind: 'group'; name: string } | { kind: 'away' }

export const ALL_GROUPS: GroupFilter = { kind: 'all' }

export function inGroup(customer: { group?: string | null; away?: boolean }, filter: GroupFilter): boolean {
  if (filter.kind === 'all') return true
  if (filter.kind === 'none') return !cleanGroupName(customer.group)
  if (filter.kind === 'away') return customer.away === true
  return sameGroup(customer.group, filter.name)
}

/** Links name a group with `?group=<name>`, customers without a group with `?ungrouped=1`, away ones with `?away=1`. */
export const UNGROUPED_PARAM = 'ungrouped'
export const AWAY_PARAM = 'away'

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/**
 * A group named in a link only counts when the shop has it; `?ungrouped=1` shows those without one; `?away=1` those
 * who have not come for a long time; else everyone.
 */
export function groupFilterFrom(
  value: string | string[] | undefined,
  groups: readonly string[],
  ungrouped?: string | string[] | undefined,
  away?: string | string[] | undefined,
): GroupFilter {
  const raw = first(value)
  const name = groups.find((group) => sameGroup(group, raw))
  if (name) return { kind: 'group', name }
  if (first(ungrouped) === '1') return { kind: 'none' }
  return first(away) === '1' ? { kind: 'away' } : ALL_GROUPS
}

/** The query string for a filter ('' for everyone). */
export function groupQuery(filter: GroupFilter): string {
  if (filter.kind === 'group') return `?group=${encodeURIComponent(filter.name)}`
  if (filter.kind === 'away') return `?${AWAY_PARAM}=1`
  return filter.kind === 'none' ? `?${UNGROUPED_PARAM}=1` : ''
}

/** Same filter (a group compared regardless of letter case). */
export function sameFilter(a: GroupFilter, b: GroupFilter): boolean {
  if (a.kind === 'group' && b.kind === 'group') return sameGroup(a.name, b.name)
  return a.kind === b.kind
}
