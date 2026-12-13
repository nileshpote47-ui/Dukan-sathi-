/*
 * Push addresses the server may send a reminder to (competitor features stage 7). A browser gives us its push address
 * when the owner turns notifications on; the server later POSTs to it, so only the known push services are accepted
 * (no other server can be made a target). Same list as the push_subscriptions.endpoint check in
 * supabase/migrations/20261213130550_reminders.sql: change both together.
 */
export const PUSH_ENDPOINT =
  /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/\S+$/

export const PUSH_ENDPOINT_MAX = 1000

export const isPushEndpoint = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= PUSH_ENDPOINT_MAX && PUSH_ENDPOINT.test(value)

/** The browser's public key and auth secret (base64url), as the database checks them. */
export const PUSH_P256DH = /^[A-Za-z0-9_-]{80,100}={0,2}$/
export const PUSH_AUTH = /^[A-Za-z0-9_-]{16,32}={0,2}$/
