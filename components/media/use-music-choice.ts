'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { musicChoiceKey, parseMusicChoice, serializeMusicChoice, type MusicChoice } from '@/lib/media/music-choice'

/*
 * The reel's music choice, shared by the music panel and the video panel on the same page (both read the same
 * phone storage; a change in one is seen by the other at once).
 */

const EVENT = 'ds:reel-music'

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function useMusicChoice(contentId: string): [MusicChoice, (choice: MusicChoice) => void] {
  const key = musicChoiceKey(contentId)
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  )
  const choice = useMemo(() => parseMusicChoice(raw), [raw])
  const setChoice = useCallback(
    (next: MusicChoice) => {
      try {
        window.localStorage.setItem(key, serializeMusicChoice(next))
      } catch {
        // Private mode or full storage: the choice then lasts only until the page is left.
      }
      window.dispatchEvent(new Event(EVENT))
    },
    [key],
  )
  return [choice, setChoice]
}
