import 'server-only'
import { cache } from 'react'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import { countOfferings } from '@/lib/data/offerings'
import { listSocialAccounts } from '@/lib/data/publishing'
import { log } from '@/lib/observability/log'
import { profileProgress } from '@/lib/profile/progress'
import { summarizeSetup, type SetupFacts, type SetupSummary } from '@/lib/setup/status'
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'
import { isMetaAppLive } from '@/services/publishing/env'

/*
 * The signed-in owner's setup journey (Phase 10, Stage D). Owner-only through RLS; statuses are computed from
 * the saved rows (lib/setup/status.ts). One read per request (cached).
 */

export type SetupRow = Tables<'business_setup'>
export type WebsiteRow = Tables<'shop_websites'>

export interface SetupState {
  business: Tables<'businesses'>
  setup: SetupRow | null
  website: WebsiteRow | null
  summary: SetupSummary
}

export const getSetupRow = cache(async (): Promise<SetupRow | null> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('business_setup').select('*').eq('owner_id', user.id).maybeSingle()
  if (error) {
    log.error('[setup] read', error.code)
    throw new Error('Could not load the setup')
  }
  return data
})

export const getWebsiteRow = cache(async (): Promise<WebsiteRow | null> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('shop_websites').select('*').eq('owner_id', user.id).maybeSingle()
  if (error) {
    log.error('[setup] website read', error.code)
    throw new Error('Could not load the website')
  }
  return data
})

/** Everything the journey needs, or null when the owner has no business yet. */
export const getSetupState = cache(async (): Promise<SetupState | null> => {
  const business = await getBusiness()
  if (!business) return null
  const [setup, website, accounts, offeringsCount] = await Promise.all([getSetupRow(), getWebsiteRow(), listSocialAccounts(), countOfferings()])
  const facts: SetupFacts = {
    profileDone: profileProgress({ business, offeringsCount }).requiredDone,
    setup,
    website,
    googleMapsUrl: business.google_business_url,
    whatsappNumber: business.whatsapp_number,
    accounts: accounts.map((a) => ({ channel: a.channel, status: a.status })),
    metaLive: isMetaAppLive(),
  }
  return { business, setup, website, summary: summarizeSetup(facts) }
})
