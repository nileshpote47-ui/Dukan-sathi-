'use client'

import { Wifi, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useI18n } from '@/lib/i18n/provider'
import { useOnline } from '@/lib/net/online'

const BACK_MS = 4000

/**
 * "नेट नाही" (competitor features stage 15): a bar over the top of the screen while the phone has no network, so the
 * owner knows a tap cannot send anything yet; when the net comes back it says so for a few seconds. Nothing is queued
 * or sent by itself: the owner taps again.
 */
export function OfflineBar() {
  const { t } = useI18n()
  const online = useOnline()
  const [back, setBack] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const wentOffline = () => {
      clearTimeout(timer)
      setBack(false)
    }
    const cameBack = () => {
      setBack(true)
      clearTimeout(timer)
      timer = setTimeout(() => setBack(false), BACK_MS)
    }
    window.addEventListener('offline', wentOffline)
    window.addEventListener('online', cameBack)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('offline', wentOffline)
      window.removeEventListener('online', cameBack)
    }
  }, [])

  const show = !online || back
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-[max(env(safe-area-inset-top),0.5rem)]">
      {show && (
        <p
          data-testid={online ? 'online-again' : 'offline-bar'}
          className={
            online
              ? 'flex max-w-xl items-center gap-2 rounded-2xl bg-success px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg'
              : 'flex max-w-xl items-center gap-2 rounded-2xl bg-foreground px-4 py-2.5 text-sm font-semibold text-background shadow-lg'
          }
        >
          {online ? <Wifi aria-hidden className="size-5 shrink-0" /> : <WifiOff aria-hidden className="size-5 shrink-0" />}
          {online ? t('offline.back') : t('offline.bar')}
        </p>
      )}
    </div>
  )
}
