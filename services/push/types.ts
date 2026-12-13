/** A phone's push address and keys (from the browser when the owner turned notifications on). */
export interface PushTarget {
  endpoint: string
  p256dh: string
  auth: string
}

/** What the notification shows (read by public/sw.js). `url` is a path inside the app. */
export interface PushPayload {
  title: string
  body: string
  url: string
  /** Same tag = a newer notification replaces the older one on the phone. */
  tag: string
  lang: string
}

/** `gone`: the push service says this phone's address no longer works (notifications were turned off there). */
export type PushResult = { ok: true } | { ok: false; gone: boolean }

export type PushProviderId = 'web-push' | 'mock'

export interface PushProvider {
  readonly id: PushProviderId
  send(target: PushTarget, payload: PushPayload): Promise<PushResult>
}
