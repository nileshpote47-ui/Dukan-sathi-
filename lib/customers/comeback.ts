import { COMEBACK_LINE_MAX } from '@/lib/config/customers'
import type { Translate } from '@/lib/i18n'
import { daysSinceVisit, isAway } from '@/lib/customers/visits'

/*
 * "परत या" message (competitor features stage 30, owner's choice 2026-12-16; report feature 19). Pure: who gets it
 * (customers who still want messages and whose noted last visit is CUSTOMER_AWAY_DAYS or more days ago, the ones
 * who stayed away the shortest first: they are the likeliest to come back) and the words they get: the approved
 * greeting (with the customer's name when one is saved), the owner's own line word for word (optional; nothing is
 * invented) and the shop's name. The stop line is added by offerText(). The number of days and the date stay on the
 * owner's screen and are never put in the message.
 */

export interface ComebackContact {
  id: string
  name: string | null
  phone_e164: string
  customer_group: string | null
  last_visit_on: string | null
  opted_out_at: string | null
}

export interface ComebackCustomer {
  id: string
  /** The name shown to the owner (the number when no name is saved). */
  name: string
  phone: string
  group: string | null
  /** Whole days since the noted last visit (owner's screen only). */
  days: number
  /** The customer's name for the greeting, or null (no name, or a name that is only a number). */
  greetName: string | null
}

/** A name worth greeting with: not empty and not just a phone number. */
export function greetingName(name: string | null | undefined): string | null {
  const who = (name ?? '').replace(/\s+/g, ' ').trim()
  return who !== '' && !/^[+\d\s()-]+$/.test(who) ? who : null
}

/** Customers to invite back, the shortest time away first (then by name). Customers who said no are never listed. */
export function comebackCustomers(contacts: readonly ComebackContact[], todayKey: string, locale = 'mr'): ComebackCustomer[] {
  return contacts
    .filter((c) => !c.opted_out_at && isAway(c.last_visit_on, todayKey))
    .map((c) => ({
      id: c.id,
      name: c.name?.trim() || c.phone_e164,
      phone: c.phone_e164,
      group: c.customer_group,
      days: daysSinceVisit(c.last_visit_on, todayKey) ?? 0,
      greetName: greetingName(c.name),
    }))
    .sort((a, b) => a.days - b.days || a.name.localeCompare(b.name, locale))
}

/** The owner's line as it goes in the message: one line, spaces tidied, within the limit. */
export function cleanComebackLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, COMEBACK_LINE_MAX).trim()
}

/** The approved greeting in the shop's post language (words `comeback.message.*`), with the name when there is one. */
export function comebackGreeting(t: Translate, greetName: string | null): string {
  return greetName ? t('comeback.message.named', { name: greetName }) : t('comeback.message.plain')
}

/** The message body (before the stop line): the greeting, the owner's line when written, the shop's name. */
export function comebackMessage({ greeting, line, shop }: { greeting: string; line: string; shop: string }): string {
  const words = cleanComebackLine(line)
  const parts = [greeting.trim(), ...(words ? [words] : []), `— ${shop.replace(/\s+/g, ' ').trim()}`]
  return parts.join('\n\n')
}
