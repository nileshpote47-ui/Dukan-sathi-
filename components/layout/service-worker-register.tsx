'use client'

import { useEffect } from 'react'

// Registers /sw.js so Chrome offers "Install app". Production only, so local runs and tests
// are never served through a worker.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Installing is optional; the site works the same without the worker.
    })
  }, [])
  return null
}
