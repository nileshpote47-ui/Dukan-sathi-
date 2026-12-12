import { normalizePhone } from '@/lib/validation/publishing'

/*
 * Customers picked from the phone's contacts (Android Contact Picker, competitor features stage 3). Pure: turns the
 * picker's result into names and WhatsApp numbers, keeps the first number of each contact that is a real mobile,
 * drops repeats and says how many had no usable number. Nothing here is saved; the owner confirms first.
 */

/** One contact as the browser's Contact Picker returns it (`navigator.contacts.select(['name', 'tel'])`). */
export interface PickedContact {
  name?: string[]
  tel?: string[]
}

export interface PickedCustomer {
  name: string
  /** +91… */
  phone: string
}

export interface PickedResult {
  customers: PickedCustomer[]
  /** Contacts without a usable mobile number. */
  skipped: number
}

const cleanName = (value: string | undefined) => (value ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)

export function pickedCustomers(contacts: readonly PickedContact[]): PickedResult {
  const seen = new Set<string>()
  const customers: PickedCustomer[] = []
  let skipped = 0
  for (const contact of contacts) {
    const phone = (contact.tel ?? []).map((tel) => normalizePhone(tel)).find((p): p is string => p !== null)
    if (!phone) {
      skipped += 1
      continue
    }
    if (seen.has(phone)) continue
    seen.add(phone)
    // A contact saved without a name is shown (and saved) under its number.
    customers.push({ name: cleanName(contact.name?.find((n) => cleanName(n))) || phone, phone })
  }
  return { customers, skipped }
}

/** The Contact Picker exists only in some browsers (Chrome on Android); elsewhere the owner adds customers by hand. */
export function canPickContacts(nav: unknown): boolean {
  const contacts = (nav as { contacts?: { select?: unknown } } | undefined)?.contacts
  return typeof contacts?.select === 'function'
}
