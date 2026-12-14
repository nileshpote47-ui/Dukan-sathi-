'use client'

import { useEffect } from 'react'
import { OWNER_MARK_PARAM, VISIT_PATH } from '@/lib/config/website-visits'
import { istDateKey } from '@/lib/utils/datetime'
import { decideVisit, type VisitStore } from '@/lib/website/visits'

/** The visitor's own browser storage; when it is blocked nothing is remembered (the visit may then count again). */
const store: VisitStore = {
  get(key) {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      // Storage blocked (private window): nothing to remember.
    }
  },
}

/**
 * Website visits (competitor features stage 16): once the shop's page is really shown on a phone, tells the shop's own
 * address "someone opened this page" (POST /visit, nothing in it). One phone is counted once per India-time day; the
 * owner's phone (opened from the app) never. Only on the shop's own address, never on a page loaded ahead of time.
 */
export function VisitCounter({ slug }: { slug: string }) {
  useEffect(() => {
    // Only on <slug>.dukaansathi.co.in (or <slug>.localhost in tests), where /visit reaches the counting route.
    if (!window.location.hostname.startsWith(`${slug}.`)) return

    const send = () => {
      const decision = decideVisit(slug, window.location.search, istDateKey(new Date()), store)
      if (decision === 'owner-marked') {
        // A copied link must never carry the owner's mark.
        const url = new URL(window.location.href)
        url.searchParams.delete(OWNER_MARK_PARAM)
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
      }
      if (decision !== 'count') return
      try {
        if (navigator.sendBeacon?.(VISIT_PATH)) return
      } catch {
        // Fall through to fetch.
      }
      fetch(VISIT_PATH, { method: 'POST', keepalive: true, credentials: 'omit', cache: 'no-store' }).catch(() => {})
    }

    // A page loaded ahead of time is counted only if the visitor really opens it.
    const doc = document as Document & { prerendering?: boolean }
    if (doc.prerendering) {
      document.addEventListener('prerenderingchange', send, { once: true })
      return () => document.removeEventListener('prerenderingchange', send)
    }
    send()
  }, [slug])

  return null
}
