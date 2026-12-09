import type { AuthError } from '@supabase/supabase-js'
import type { MessageKey } from '@/lib/i18n'

/**
 * Turn a Supabase Auth error into a message the user can understand.
 * Raw error text is never shown (it can leak details).
 */
export function authErrorMessage(error: AuthError | null | undefined): MessageKey {
  if (!error) return 'errors.generic'
  switch (error.code) {
    case 'invalid_credentials':
      return 'errors.invalidCredentials'
    case 'email_not_confirmed':
      return 'errors.emailNotConfirmed'
    case 'user_already_exists':
    case 'email_exists':
      return 'errors.userExists'
    case 'weak_password':
      // Leaked password protection (Supabase Pro): the password is long enough but appears in known leaks.
      return weakReasons(error).includes('pwned') ? 'errors.leakedPassword' : 'errors.weakPassword'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'errors.rateLimited'
    case 'email_address_not_authorized':
      return 'errors.emailNotAllowed'
    case 'email_address_invalid':
      return 'errors.emailInvalid'
    case 'signup_disabled':
      return 'errors.signupDisabled'
    case 'phone_provider_disabled':
    case 'sms_send_failed':
      return 'auth.phone.sendFailed'
    case 'over_sms_send_rate_limit':
      return 'auth.phone.tooMany'
    case 'otp_expired':
      return 'auth.phone.codeWrong'
    case 'phone_exists':
      return 'auth.phone.taken'
    case 'reauthentication_needed':
      return 'auth.reauthNeeded'
    case 'session_expired':
    case 'session_not_found':
    case 'refresh_token_not_found':
      return 'errors.sessionExpired'
  }
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return 'errors.network'
  return 'errors.generic'
}

/** AuthWeakPasswordError carries `reasons` ('length' | 'characters' | 'pwned'). */
function weakReasons(error: AuthError): string[] {
  const reasons = (error as { reasons?: unknown }).reasons
  return Array.isArray(reasons) ? reasons.filter((r): r is string => typeof r === 'string') : []
}
