import { useSyncExternalStore } from 'react'

/*
 * Small values kept only in the owner's own browser (competitor features stage 3 offers, stage 15 drafts). Pages work
 * the same without them: a private window or blocked storage just means nothing is remembered. Every read and write is
 * wrapped, because the browser can refuse either.
 *
 * `local` stays until it is cleared (Create's writing box, the profile description, offers). `session` lasts only while
 * the tab is open, so it survives a reload when the net drops but not closing the tab: used for words that belong to
 * someone else (a customer's review), which are never kept for long.
 */
export type StoreArea = 'local' | 'session'

const STORE_EVENT = 'ds-offer-store'

/** Every stage 15 draft key starts with this. */
export const DRAFT_PREFIX = 'ds-draft:'

/**
 * What "Log out" removes from the phone: the stage 15 drafts and the customer pages' offer words and "पाठवलं" ticks
 * (stages 3 to 5), so the next person on a shared phone sees none of them. Other keys (e.g. `ds_fonts`) stay.
 */
export const LOG_OUT_PREFIXES = [DRAFT_PREFIX, 'ds-offer-draft', 'ds-offer-sent', 'ds-fest-offer-', 'ds-bday-sent', 'ds-list-sent', 'ds-review-sent', 'ds-crop-sent', 'ds-comeback-', 'ds-jatra-'] as const

/** One draft per box and shop: `scope` is the shop's id, so two owners on one phone never see each other's words. */
export const draftKey = (box: string, scope: string) => `${DRAFT_PREFIX}${box}:${scope}`

function storage(area: StoreArea): Storage | null {
  try {
    return area === 'session' ? window.sessionStorage : window.localStorage
  } catch {
    return null
  }
}

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(STORE_EVENT, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(STORE_EVENT, callback)
  }
}

export function readStored(key: string, area: StoreArea = 'local'): string | null {
  try {
    return storage(area)?.getItem(key) ?? null
  } catch {
    return null
  }
}

export function parseStored<T>(raw: string | null): T | null {
  try {
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function writeStored(key: string, value: unknown, area: StoreArea = 'local') {
  try {
    storage(area)?.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new Event(STORE_EVENT))
  } catch {
    // Private window, full or blocked storage: it is just not remembered.
  }
}

export function removeStored(key: string, area: StoreArea = 'local') {
  try {
    storage(area)?.removeItem(key)
    window.dispatchEvent(new Event(STORE_EVENT))
  } catch {
    // Nothing to do: storage is blocked.
  }
}

/** Removes every key in `LOG_OUT_PREFIXES` from this browser (on "Log out"). */
export function clearDrafts() {
  for (const area of ['local', 'session'] as const) {
    try {
      const store = storage(area)
      if (!store) continue
      const keys: string[] = []
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i)
        if (key && LOG_OUT_PREFIXES.some((prefix) => key.startsWith(prefix))) keys.push(key)
      }
      for (const key of keys) store.removeItem(key)
    } catch {
      // Storage blocked: there is nothing stored either.
    }
  }
}

/** The raw stored string; null on the server and during hydration, so the first render matches the server's. */
export const useStored = (key: string, area: StoreArea = 'local') =>
  useSyncExternalStore(
    subscribe,
    () => readStored(key, area),
    () => null,
  )
