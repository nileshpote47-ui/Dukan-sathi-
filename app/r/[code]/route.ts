import { NextResponse, type NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth/dal'
import { normalizeReferralCode, REFERRAL_COOKIE, REFERRAL_COOKIE_DAYS, REFERRAL_PATH } from '@/lib/config/referral'
import { claimReferral } from '@/lib/services/referral'

/**
 * A shop's shared link, /r/<code> (competitor features stage 3). A new visitor keeps the code on their phone for
 * REFERRAL_COOKIE_DAYS and goes to sign-up; it is claimed once their shop exists (claimReferralFromCookie()). Someone
 * already signed in claims it now and sees the referral page. Nothing is rewarded here: only the signed payment webhook
 * rewards, when the new shop pays the Automatic setup fee.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeReferralCode((await params).code)
  if (!code) return NextResponse.redirect(new URL('/', request.url))

  if (await getCurrentUser()) {
    await claimReferral(code)
    const response = NextResponse.redirect(new URL(REFERRAL_PATH, request.url))
    response.cookies.delete(REFERRAL_COOKIE)
    return response
  }

  const response = NextResponse.redirect(new URL('/signup', request.url))
  response.cookies.set(REFERRAL_COOKIE, code, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: REFERRAL_COOKIE_DAYS * 24 * 60 * 60,
  })
  return response
}
