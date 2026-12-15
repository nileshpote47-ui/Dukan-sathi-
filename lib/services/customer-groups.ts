import 'server-only'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import { CUSTOMER_GROUPS_MAX, CUSTOMER_LIST_MAX } from '@/lib/config/customers'
import { cleanGroupName, matchGroup, sameGroup } from '@/lib/customers/groups'
import type { MessageKey } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import type { GroupRenameInput } from '@/lib/validation/publishing'

/*
 * Customer groups (competitor features stage 21, owner's choice 2026-12-15): one group of the owner's own words per
 * customer, kept only in whatsapp_contacts.customer_group (owners read and change only their own customers: RLS).
 * A typed name that the shop already has (letter case aside) joins that group; a shop has at most
 * CUSTOMER_GROUPS_MAX groups (the database checks it again: whatsapp_contacts_group_limit(), once per statement).
 */

type Supabase = Awaited<ReturnType<typeof createClient>>
type GroupResult = { ok: true; group: string | null } | { ok: false; error: MessageKey }

async function shopGroups(supabase: Supabase, ownerId: string): Promise<string[] | null> {
  const { data, error } = await supabase
    .from('whatsapp_contacts')
    .select('customer_group')
    .eq('owner_id', ownerId)
    .not('customer_group', 'is', null)
    .limit(CUSTOMER_LIST_MAX)
  if (error) {
    log.error('[customers] groups', error.code)
    return null
  }
  return [...new Set((data ?? []).map((row) => row.customer_group).filter((g): g is string => Boolean(g)))]
}

/** The group to save for a customer: null for none, the shop's own spelling for an existing group, or a new one. */
export async function resolveCustomerGroup(supabase: Supabase, ownerId: string, raw: string | undefined): Promise<GroupResult> {
  const clean = cleanGroupName(raw)
  if (!clean) return { ok: true, group: null }
  const groups = await shopGroups(supabase, ownerId)
  if (!groups) return { ok: false, error: 'errors.saveFailed' }
  const group = matchGroup(clean, groups)
  if (!groups.includes(group) && groups.length >= CUSTOMER_GROUPS_MAX) return { ok: false, error: 'customers.group.tooMany' }
  return { ok: true, group }
}

/**
 * Several customers' groups at once (a file, competitor features stage 22): each name → the shop's spelling of an
 * existing group or a new one (names in the same batch that differ only in letter case become one group), or the
 * 20-group rule when the new ones would not fit. Keys are the tidied names; '' = no group.
 */
export async function resolveCustomerGroups(
  supabase: Supabase,
  ownerId: string,
  raws: readonly (string | undefined)[],
): Promise<{ ok: true; groups: Map<string, string> } | { ok: false; error: MessageKey }> {
  const names = [...new Set(raws.map((raw) => cleanGroupName(raw)).filter(Boolean))]
  const result = new Map<string, string>()
  if (names.length === 0) return { ok: true, groups: result }
  const existing = await shopGroups(supabase, ownerId)
  if (!existing) return { ok: false, error: 'errors.saveFailed' }
  const known = [...existing]
  for (const name of names) {
    const group = matchGroup(name, known)
    if (!known.includes(group)) known.push(group)
    result.set(name, group)
  }
  if (known.length > CUSTOMER_GROUPS_MAX && known.length > existing.length) return { ok: false, error: 'customers.group.tooMany' }
  return { ok: true, groups: result }
}

/** A refused write because of the 20-group rule reads as that rule, not as a failure. */
export function groupWriteError(code: string | undefined, message: string | undefined): MessageKey | null {
  return code === '23514' && (message ?? '').includes('customer groups') ? 'customers.group.tooMany' : null
}

async function ownerContext() {
  const user = await requireUser()
  const business = await getBusiness()
  if (!business?.onboarding_completed_at) return null
  return { user, business }
}

/** Every customer of one group moves to the new name (joining that group when the shop already has it). */
export async function renameCustomerGroup(input: GroupRenameInput): Promise<{ ok: true } | { ok: false; error: MessageKey }> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const groups = await shopGroups(supabase, ctx.user.id)
  if (!groups) return { ok: false, error: 'errors.saveFailed' }
  const from = groups.find((group) => sameGroup(group, input.from))
  if (!from) return { ok: false, error: 'customers.group.gone' }
  const to = matchGroup(input.to, groups.filter((group) => group !== from))
  if (to === from) return { ok: true }
  const { error } = await supabase.from('whatsapp_contacts').update({ customer_group: to }).eq('owner_id', ctx.user.id).eq('customer_group', from)
  if (error) {
    log.error('[customers] rename group', error.code)
    return { ok: false, error: groupWriteError(error.code, error.message) ?? 'errors.saveFailed' }
  }
  return { ok: true }
}

/** The group goes; its customers stay in the list without a group. */
export async function removeCustomerGroup(name: string): Promise<{ ok: true } | { ok: false; error: MessageKey }> {
  const ctx = await ownerContext()
  if (!ctx) return { ok: false, error: 'errors.saveFailed' }
  const supabase = await createClient()
  const groups = await shopGroups(supabase, ctx.user.id)
  if (!groups) return { ok: false, error: 'errors.saveFailed' }
  const group = groups.find((g) => sameGroup(g, name))
  if (!group) return { ok: false, error: 'customers.group.gone' }
  const { error } = await supabase.from('whatsapp_contacts').update({ customer_group: null }).eq('owner_id', ctx.user.id).eq('customer_group', group)
  if (error) {
    log.error('[customers] remove group', error.code)
    return { ok: false, error: 'errors.saveFailed' }
  }
  return { ok: true }
}
