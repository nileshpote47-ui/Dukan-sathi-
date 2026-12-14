import { useState } from 'react'
import { parseStored, removeStored, type StoreArea, useStored, writeStored } from './store'

/**
 * A writing box whose words are kept in this browser while the owner types (competitor features stage 15), so a
 * dropped net, a reload or a closed app does not lose them. Nothing goes to the server: the box is sent only by the
 * owner's own tap, as before.
 *
 * - `initial` is what the box starts with when nothing is kept (e.g. the saved description). With `preferInitial`, a
 *   non-empty `initial` wins over the kept words (Create opened from "Edit" on an idea).
 * - `restored` is true while the box shows kept words the owner has not touched yet this visit.
 * - `discard()` forgets the kept words and goes back to `initial`; `clear()` empties the box after a successful send;
 *   `forget()` only removes the kept copy (the box keeps its words, e.g. while the next screen opens).
 */
export function useDraft(
  key: string,
  { initial = '', area = 'local', preferInitial = false }: { initial?: string; area?: StoreArea; preferInitial?: boolean } = {},
) {
  const stored = parseStored<string>(useStored(key, area))
  const kept = typeof stored === 'string' && stored.trim() !== '' ? stored : null
  // null until the owner changes the box this visit.
  const [typed, setTyped] = useState<string | null>(null)
  const fromStart = preferInitial && initial ? initial : (kept ?? initial)
  const value = typed ?? fromStart

  return {
    value,
    restored: typed === null && kept !== null && fromStart === kept && kept !== initial,
    set(next: string) {
      setTyped(next)
      if (next.trim() === '') removeStored(key, area)
      else writeStored(key, next, area)
    },
    discard() {
      removeStored(key, area)
      setTyped(null)
    },
    clear() {
      removeStored(key, area)
      setTyped('')
    },
    forget() {
      removeStored(key, area)
    },
  }
}
