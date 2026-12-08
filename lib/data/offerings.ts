import 'server-only'
import { cache } from 'react'
import { requireUser } from '@/lib/auth/dal'
import { getAssetUrls } from '@/lib/data/media'
import type { OfferingKind } from '@/lib/config/offerings'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'

/** The shop's products and services (owner-only through RLS), in the owner's order. */
export interface Offering {
  id: string
  name: string
  kind: OfferingKind
  priceText: string | null
  photoAssetId: string | null
}

export const listOfferings = cache(async (): Promise<Offering[]> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('business_offerings')
    .select('id, name, kind, price_text, photo_asset_id')
    .eq('owner_id', user.id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) {
    log.error('[offerings] list', error.code)
    throw new Error('Could not load products and services')
  }
  return (data ?? []).map((o) => ({ id: o.id, name: o.name, kind: o.kind as OfferingKind, priceText: o.price_text, photoAssetId: o.photo_asset_id }))
})

/** How many products and services the shop has (profile progress). */
export const countOfferings = cache(async (): Promise<number> => {
  const user = await requireUser()
  const supabase = await createClient()
  const { count, error } = await supabase.from('business_offerings').select('id', { count: 'exact', head: true }).eq('owner_id', user.id)
  if (error) {
    log.error('[offerings] count', error.code)
    return 0
  }
  return count ?? 0
})

/** The list with short-lived signed links to each photo (journey, preview and My Dukaan). */
export async function listOfferingsWithPhotos(): Promise<(Offering & { photoUrl: string | null })[]> {
  const offerings = await listOfferings()
  const urls = await getAssetUrls(offerings.map((o) => o.photoAssetId).filter((id): id is string => Boolean(id)))
  return offerings.map((o) => ({ ...o, photoUrl: o.photoAssetId ? (urls[o.photoAssetId] ?? null) : null }))
}
