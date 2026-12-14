'use client'

import { useEffect } from 'react'
import { BRAND_FONT_FACES, BRAND_FONT_SAMPLE, FONTS_SEEN_KEY } from '@/lib/fonts'

function remember() {
  try {
    localStorage.setItem(FONTS_SEEN_KEY, '1')
  } catch {
    // Private mode or storage full: the fonts are simply chosen again next time.
  }
}

/**
 * Brand fonts on slow phones (competitor features stage 13). When the page started with the phone's own fonts,
 * download the brand fonts after the page has loaded and the phone is idle, so they never slow the first visit;
 * the next visit uses them from the first paint. The page itself does not switch fonts while it is open.
 */
export function FontWarmup() {
  useEffect(() => {
    const root = document.documentElement
    if (root.classList.contains('brand-fonts')) {
      void document.fonts.ready.then(() => {
        if (document.fonts.check(BRAND_FONT_FACES[0], BRAND_FONT_SAMPLE)) remember()
      })
      return
    }
    let cancelled = false
    const warm = () => {
      if (cancelled) return
      void Promise.all(BRAND_FONT_FACES.map((face) => document.fonts.load(face, BRAND_FONT_SAMPLE)))
        .then((loaded) => {
          if (loaded.every((faces) => faces.length > 0)) remember()
        })
        .catch(() => undefined)
    }
    const whenIdle = () => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(warm, { timeout: 10_000 }) : window.setTimeout(warm, 3000))
    if (document.readyState === 'complete') whenIdle()
    else window.addEventListener('load', whenIdle, { once: true })
    return () => {
      cancelled = true
      window.removeEventListener('load', whenIdle)
    }
  }, [])
  return null
}
