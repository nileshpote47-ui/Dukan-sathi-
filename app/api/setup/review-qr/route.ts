import { NextResponse } from 'next/server'
import sharp from 'sharp'
import { getCurrentUser } from '@/lib/auth/dal'
import { getSetupState } from '@/lib/data/setup'
import { qrSvg } from '@/lib/setup/qr'
import { slugify } from '@/lib/website/slug'
import { googleLink } from '@/lib/validation/setup'
import { GOOGLE_REVIEW_LINK_HOSTS } from '@/lib/config/setup'

/*
 * GET /api/setup/review-qr?format=png|svg — the signed-in owner's Review QR, made from their saved Google review link
 * (Phase 10, Stage D). Owner-only; never cached by shared caches. 1200 px PNG prints sharp at counter size.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ ok: false }, { status: 401 })
  const state = await getSetupState()
  const link = state?.setup?.google_review_url ? googleLink(state.setup.google_review_url, GOOGLE_REVIEW_LINK_HOSTS) : null
  if (!state || !link) return NextResponse.json({ ok: false }, { status: 404 })

  const format = new URL(request.url).searchParams.get('format') === 'svg' ? 'svg' : 'png'
  const name = `review-qr-${slugify(state.business.business_name) || 'shop'}`
  const svg = qrSvg(link, 1200)
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
  if (format === 'svg') {
    return new NextResponse(svg, { headers: { ...headers, 'Content-Type': 'image/svg+xml', 'Content-Disposition': `attachment; filename="${name}.svg"` } })
  }
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
  return new NextResponse(new Uint8Array(png), { headers: { ...headers, 'Content-Type': 'image/png', 'Content-Disposition': `attachment; filename="${name}.png"` } })
}
