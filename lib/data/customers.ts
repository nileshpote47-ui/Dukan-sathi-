import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { CUSTOMER_LIST_MAX } from '@/lib/config/customers'
import { birthdayOf, birthdaysToday, type BirthdayCustomer } from '@/lib/customers/birthdays'
import { istDateKey } from '@/lib/utils/datetime'
import { createClient } from '@/lib/supabase/server'
import { log } from '@/lib/observability/log'

/** How many customers in the owner's list still want messages (for the Home card; competitor features stage 3). */
export async function countActiveCustomers(): Promise<number> {
  const user = await requireUser()
  const supabase = await createClient()
  const { count, error } = await supabase
    .from('whatsapp_contacts')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', user.id)
    .is('opted_out_at', null)
  if (error) {
    log.error('[customers] count', error.code)
    return 0
  }
  return count ?? 0
}

/**
 * Customers who still want messages and have a birthday saved (competitor features stage 4), for Home and the
 * birthdays page. Read-only, the owner's own rows (DAL + RLS). Home must never break: any error gives an empty list.
 */
export async function listBirthdayCustomers(): Promise<BirthdayCustomer[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('whatsapp_contacts')
    .select('id, name, phone_e164, birthday_month, birthday_day')
    .eq('owner_id', user.id)
    .is('opted_out_at', null)
    .not('birthday_month', 'is', null)
    .order('name')
    .limit(CUSTOMER_LIST_MAX)
  if (error) {
    log.error('[customers] birthdays', error.code)
    return []
  }
  return (data ?? []).flatMap((row) => {
    const birthday = birthdayOf(row)
    return birthday ? [{ id: row.id, name: row.name ?? row.phone_e164, phone: row.phone_e164, birthday }] : []
  })
}

/** Today's (IST) birthdays among the owner's customers, for the Home card. */
export const getTodaysBirthdays = cache(async (now: Date = new Date()): Promise<BirthdayCustomer[]> => birthdaysToday(await listBirthdayCustomers(), istDateKey(now)))
