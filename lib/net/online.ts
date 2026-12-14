import { useSyncExternalStore } from 'react'

/*
 * Is the phone online? (competitor features stage 15.) `navigator.onLine === false` reliably means "no network at all";
 * `true` only means a network is there, so a send can still fail, which `trySend()` also catches.
 */
function subscribe(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

/** True on the server and during hydration (nothing to warn about yet). */
export const useOnline = () =>
  useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  )

export const browserOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false

export type SendOutcome<T> = { sent: true; value: T } | { sent: false; offline: boolean }

/**
 * Calls a Server Action without letting a dropped connection throw to the error page (which would lose what the owner
 * typed). With no network it does not try at all; if the call itself fails, `offline` says whether the net was the
 * reason. The action's own answers (`ok: false` and its message) come back as `value` as usual.
 */
export async function trySend<T>(action: () => Promise<T>): Promise<SendOutcome<T>> {
  if (browserOffline()) return { sent: false, offline: true }
  try {
    return { sent: true, value: await action() }
  } catch {
    return { sent: false, offline: browserOffline() }
  }
}
