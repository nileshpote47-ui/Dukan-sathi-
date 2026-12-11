import 'server-only'
import type { MessageKey } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { BillingError } from '@/services/billing/types'

/** Friendly message per provider error (details are logged on the server, never shown). */
const BILLING_ERRORS: Record<BillingError['code'], MessageKey> = {
  not_configured: 'billing.error.notConfigured',
  plan_mismatch: 'billing.error.notConfigured',
  provider_error: 'billing.error.provider',
  invalid_request: 'billing.error.provider',
}

export function billingFailure(error: unknown, what: string): { ok: false; error: MessageKey } {
  if (error instanceof BillingError) {
    log.error(`[billing] ${what}`, { code: error.code, message: error.message.slice(0, 300) })
    return { ok: false, error: BILLING_ERRORS[error.code] }
  }
  log.error(`[billing] ${what}`, error instanceof Error ? error.message.slice(0, 300) : 'unknown')
  return { ok: false, error: 'billing.error.provider' }
}
