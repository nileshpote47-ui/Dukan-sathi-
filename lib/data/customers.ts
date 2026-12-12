import 'server-only'
import { requireUser } from '@/lib/auth/dal'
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
