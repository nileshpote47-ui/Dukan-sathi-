import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'

/** The push addresses of the owner's phones with notifications on (Settings shows whether this phone is one). */
export async function getMyPushEndpoints(): Promise<string[]> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('push_subscriptions').select('endpoint').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(10)
  if (error) log.error('[push] phones read', error.code)
  return (data ?? []).map((row) => row.endpoint)
}
