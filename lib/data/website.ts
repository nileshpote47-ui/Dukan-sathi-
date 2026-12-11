import 'server-only'
import { WEBSITE_MAX_OFFERINGS } from '@/lib/config/website'
import { getAssetUrls } from '@/lib/data/media'
import { listOfferingsWithPhotos } from '@/lib/data/offerings'
import { getSetupState } from '@/lib/data/setup'
import { buildSiteContent, type SiteContent } from '@/lib/website/content'

/*
 * The website preview (Phase 10, Stage D): built from the owner's saved profile right now, with short-lived picture
 * links, so the owner sees exactly what approving will freeze into the public snapshot. Owner-only (RLS).
 */
export async function getWebsitePreview(language: string | null): Promise<SiteContent | null> {
  const state = await getSetupState()
  if (!state) return null
  const [offerings, logo] = await Promise.all([
    listOfferingsWithPhotos(),
    state.business.logo_asset_id ? getAssetUrls([state.business.logo_asset_id]) : Promise.resolve({} as Record<string, string>),
  ])
  return buildSiteContent({
    business: state.business,
    offerings: offerings.slice(0, WEBSITE_MAX_OFFERINGS).map((o) => ({ name: o.name, kind: o.kind, priceText: o.priceText, photoUrl: o.photoUrl })),
    logoUrl: (state.business.logo_asset_id && logo[state.business.logo_asset_id]) || null,
    reviewUrl: state.setup?.google_review_url ?? null,
    language,
  })
}
