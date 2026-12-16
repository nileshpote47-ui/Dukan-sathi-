'use server'

import { revalidatePath } from 'next/cache'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CROPS_PATH } from '@/lib/config/crops'
import { BIRTHDAYS_PATH, CUSTOMERS_FILE_PATH, CUSTOMERS_PATH, CUSTOMERS_SEND_PATH, FESTIVAL_OFFER_PATH } from '@/lib/config/customers'
import { allowRequest } from '@/lib/security/rate-limit'
import { removeCustomerGroup, renameCustomerGroup } from '@/lib/services/customer-groups'
import {
  addWhatsAppContact,
  addWhatsAppContacts,
  completeWhatsAppSignup,
  deleteWhatsAppContact,
  disconnectAccount,
  importWhatsAppContacts,
  markWhatsAppContactVisit,
  optOutWhatsAppContact,
  updateWhatsAppContact,
} from '@/lib/services/publishing'
import { validationFailure, type ActionResult } from '@/lib/validation/result'
import {
  contactBatchSchema,
  contactImportSchema,
  contactInputSchema,
  contactUpdateSchema,
  groupRemoveSchema,
  groupRenameSchema,
  idSchema,
  whatsappSignupSchema,
} from '@/lib/validation/publishing'

/*
 * Accounts and WhatsApp customers. Every action re-checks the session; ownership comes from it. The customer list is
 * used by the Pro WhatsApp page and by "माझे ग्राहक" (competitor features stage 3, Lite and Pro; birthdays: stage 4;
 * groups: stage 21, which also filter the offer, festival offer and item list senders; the customer file: stage 22;
 * last visits: stage 28).
 */

function revalidateCustomers() {
  revalidatePath('/dashboard/accounts/whatsapp')
  revalidatePath(CUSTOMERS_PATH)
  revalidatePath(CUSTOMERS_SEND_PATH)
  revalidatePath(BIRTHDAYS_PATH)
  revalidatePath(FESTIVAL_OFFER_PATH)
  revalidatePath('/dashboard/ready/list')
  revalidatePath(CUSTOMERS_FILE_PATH)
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

/**
 * Customers from a file the owner picked (competitor features stage 22), CUSTOMER_BATCH_MAX at a time, after one
 * consent tick: new numbers only, each with the group and birthday from the file.
 */
export async function importContactsAction(
  input: unknown,
): Promise<ActionResult<{ added: number; existing: number; crops: number; cropsFailed: boolean }>> {
  await requireOnboardedBusiness()
  const parsed = contactImportSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('customers_import'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await importWhatsAppContacts(parsed.data)
  revalidateCustomers()
  if (result.ok && (result.crops > 0 || result.cropsFailed)) revalidatePath(CROPS_PATH)
  return result.ok ? { ok: true, data: { added: result.added, existing: result.existing, crops: result.crops, cropsFailed: result.cropsFailed } } : result
}

/** A customer's name, group or birthday changed on "माझे ग्राहक" (competitor features stage 4; group: stage 21). */
export async function updateContactAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = contactUpdateSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('customer_edit'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await updateWhatsAppContact(parsed.data)
  revalidateCustomers()
  return result.ok ? { ok: true, message: 'customers.edit.saved' } : result
}

/** A customer group gets a new name (competitor features stage 21); its customers move with it. */
export async function renameGroupAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = groupRenameSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('customer_group'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await renameCustomerGroup(parsed.data)
  revalidateCustomers()
  return result.ok ? { ok: true, message: 'customers.group.renamed' } : result
}

/** A customer group is removed (competitor features stage 21); its customers stay in the list without a group. */
export async function removeGroupAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = groupRemoveSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await allowRequest('customer_group'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await removeCustomerGroup(parsed.data.name)
  revalidateCustomers()
  return result.ok ? { ok: true, message: 'customers.group.removed' } : result
}

/** "आज आले" (competitor features stage 28): the customer came to the shop today, India time. */
export async function markVisitAction(contactId: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const id = idSchema.safeParse(contactId)
  if (!id.success) return { ok: false, error: 'errors.validation' }
  if (!(await allowRequest('customer_visit'))) return { ok: false, error: 'errors.rateLimited' }
  const result = await markWhatsAppContactVisit(id.data)
  revalidateCustomers()
  return result.ok ? { ok: true, message: 'customers.visit.marked' } : result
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
