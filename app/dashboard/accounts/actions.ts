'use server'

import { revalidatePath } from 'next/cache'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { BIRTHDAYS_PATH, CUSTOMERS_PATH, CUSTOMERS_SEND_PATH } from '@/lib/config/customers'
import { allowRequest } from '@/lib/security/rate-limit'
import {
  addWhatsAppContact,
  addWhatsAppContacts,
  completeWhatsAppSignup,
  deleteWhatsAppContact,
  disconnectAccount,
  optOutWhatsAppContact,
  updateWhatsAppContact,
} from '@/lib/services/publishing'
import { validationFailure, type ActionResult } from '@/lib/validation/result'
import { contactBatchSchema, contactInputSchema, contactUpdateSchema, idSchema, whatsappSignupSchema } from '@/lib/validation/publishing'

/*
 * Accounts and WhatsApp customers. Every action re-checks the session; ownership comes from it. The customer list is
 * used by the Pro WhatsApp page and by "माझे ग्राहक" (competitor features stage 3, Lite and Pro; birthdays: stage 4).
 */

function revalidateCustomers() {
  revalidatePath('/dashboard/accounts/whatsapp')
  revalidatePath(CUSTOMERS_PATH)
  revalidatePath(CUSTOMERS_SEND_PATH)
  revalidatePath(BIRTHDAYS_PATH)
}

export async function disconnectAccountAction(accountId: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const id = idSchema.safeParse(accountId)
  if (!id.success) return { ok: false, error: 'errors.validation' }
  const result = await disconnectAccount(id.data)
  revalidatePath('/dashboard/accounts')
  return result.ok ? { ok: true, message: 'publishing.accounts.disconnected' } : result
}

/** Embedded Signup finished in the browser: exchange the code on the server. */
export async function connectWhatsAppAction(input: unknown): Promise<ActionResult<{ count: number }>> {
  await requireOnboardedBusiness()
  const parsed = whatsappSignupSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'publishing.accounts.connectFailed' }
  const result = await completeWhatsAppSignup(parsed.data)
  revalidatePath('/dashboard/accounts')
  return result.ok ? { ok: true, data: { count: result.count } } : result
}

export async function addContactAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = contactInputSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('customers_save'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await addWhatsAppContact(parsed.data)
  revalidateCustomers()
  return result.ok ? { ok: true, message: 'publishing.contacts.added' } : result
}

/** Customers picked from the phone's contacts, saved after the owner ticks that they all agreed (stage 3). */
export async function addContactsAction(input: unknown): Promise<ActionResult<{ added: number; existing: number }>> {
  await requireOnboardedBusiness()
  const parsed = contactBatchSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('customers_save'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await addWhatsAppContacts(parsed.data)
  revalidateCustomers()
  return result.ok ? { ok: true, data: { added: result.added, existing: result.existing } } : result
}

/** A customer's name or birthday changed on "माझे ग्राहक" (competitor features stage 4). */
export async function updateContactAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = contactUpdateSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('customer_edit'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await updateWhatsAppContact(parsed.data)
  revalidateCustomers()
  return result.ok ? { ok: true, message: 'customers.edit.saved' } : result
}

export async function optOutContactAction(contactId: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const id = idSchema.safeParse(contactId)
  if (!id.success) return { ok: false, error: 'errors.validation' }
  const result = await optOutWhatsAppContact(id.data)
  revalidateCustomers()
  return result.ok ? { ok: true, message: 'publishing.contacts.updated' } : result
}

export async function deleteContactAction(contactId: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const id = idSchema.safeParse(contactId)
  if (!id.success) return { ok: false, error: 'errors.validation' }
  const result = await deleteWhatsAppContact(id.data)
  revalidateCustomers()
  return result.ok ? { ok: true, message: 'publishing.contacts.updated' } : result
}
