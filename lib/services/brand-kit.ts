import 'server-only'
import { requireUser } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'
import type { BrandColorsInput } from '@/lib/validation/brand-kit'
import { dbError, type ServiceResult } from './errors'

/*
 * Brand Kit writes (logo and colours). Callers validate input with lib/validation/brand-kit.ts first.
 * Each function resolves the signed-in owner itself; row level security and the composite foreign key
 * (businesses_logo_asset_owner_fkey) enforce that only the owner's own picture can be the logo.
 */

export async function saveBrandColors(values: BrandColorsInput): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  const { data, error } = await supabase.from('businesses').update(values).eq('owner_id', user.id).select('id')
  if (error) return dbError(error)
  return data?.length ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}

/** Use one of the owner's ready pictures as the logo, or remove the logo (null). The picture itself is kept. */
export async function setLogo(assetId: string | null): Promise<ServiceResult> {
  const user = await requireUser()
  const supabase = await createClient()
  if (assetId) {
    const { data: asset, error } = await supabase
      .from('media_assets')
      .select('id')
      .eq('owner_id', user.id)
      .eq('id', assetId)
      .eq('asset_type', 'IMAGE')
      .eq('status', 'READY')
      .maybeSingle()
    if (error) return dbError(error)
    if (!asset) return { ok: false, error: 'media.error.notFound' }
  }
  const { data, error } = await supabase.from('businesses').update({ logo_asset_id: assetId }).eq('owner_id', user.id).select('id')
  if (error) return dbError(error)
  return data?.length ? { ok: true } : { ok: false, error: 'errors.saveFailed' }
}
