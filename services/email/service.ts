import 'server-only'
import { MockEmailProvider } from './providers/mock'
import { ResendEmailProvider } from './providers/resend'
import type { EmailMessage, EmailProvider, EmailResult } from './types'

/*
 * The only way the app sends its own emails (competitor features stage 7: reminder emails). Sign-in emails are sent
 * by Supabase, not here.
 *   RESEND_API_KEY   server-only; without it the app sends no emails (reminders still show in the app)
 *   EMAIL_FROM       optional sender, default "Dukaan Sathi <no-reply@dukaansathi.co.in>" (the verified domain)
 *   EMAIL_PROVIDER   'mock' for tests (refused in production)
 */

const DEFAULT_FROM = 'Dukaan Sathi <no-reply@dukaansathi.co.in>'

export function getEmailProvider(): EmailProvider | null {
  if (process.env.EMAIL_PROVIDER?.trim() === 'mock' && process.env.VERCEL_ENV !== 'production') return new MockEmailProvider()
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) return null
  const replyTo = process.env.SUPPORT_EMAIL?.trim() || undefined
  return new ResendEmailProvider({ apiKey, from: process.env.EMAIL_FROM?.trim() || DEFAULT_FROM, replyTo })
}

/**
 * Addresses that must never get a real email: the test accounts (…@dukaansathi-e2e.test), local and reserved
 * names (.test, .local, .localhost, .invalid, .example, example.com/net/org).
 */
export function isTestRecipient(address: string): boolean {
  const domain = address.trim().toLowerCase().split('@').pop() ?? ''
  if (!domain || !domain.includes('.')) return true
  if (/\.(test|local|localhost|invalid|example)$/.test(domain)) return true
  return /(^|\.)example\.(com|net|org)$/.test(domain)
}

/** Sends one email. A real provider never sends to a test address ("skipped"). */
export async function sendEmail(provider: EmailProvider, message: EmailMessage): Promise<EmailResult> {
  if (provider.id !== 'mock' && isTestRecipient(message.to)) return { ok: false, reason: 'skipped' }
  return provider.send(message)
}
