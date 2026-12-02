'use server'

import { cookies } from 'next/headers'
import { isLanguageCode, VISITOR_LANGUAGE_COOKIE } from '@/lib/config/languages'

/** Remembers a signed-out visitor's language choice for a year (public pages only). */
export async function setVisitorLanguageAction(code: unknown): Promise<void> {
  if (typeof code !== 'string' || !isLanguageCode(code)) return
  ;(await cookies()).set(VISITOR_LANGUAGE_COOKIE, code, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  })
}
