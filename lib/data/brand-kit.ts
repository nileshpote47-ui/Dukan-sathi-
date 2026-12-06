import 'server-only'
import { getBusiness } from '@/lib/auth/dal'
import { brandColors, type BrandKit } from '@/lib/config/brand-kit'
import { getAssetUrls } from '@/lib/data/media'

/** The owner's Brand Kit: colours (or the defaults) and a short-lived signed link to the logo. */
export async function getBrandKit(): Promise<BrandKit> {
  const business = await getBusiness()
  const colors = brandColors(business ?? { brand_primary_color: null, brand_accent_color: null })
  const logoAssetId = business?.logo_asset_id ?? null
  const urls = logoAssetId ? await getAssetUrls([logoAssetId]) : {}
  return { ...colors, logoAssetId, logoUrl: logoAssetId ? (urls[logoAssetId] ?? null) : null }
}
