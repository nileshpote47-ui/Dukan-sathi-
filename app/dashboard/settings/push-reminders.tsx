'use client'

import { BellRing } from 'lucide-react'
import { useEffect, useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { FormError } from '@/components/ui/states'
import { useToast } from '@/components/ui/toast'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { removePushSubscriptionAction, savePushSubscriptionAction, sendTestPushAction } from './push-actions'

/*
 * "फोनवर सूचना" in Settings (competitor features stage 7): turns reminder notifications on or off for THIS phone.
 * The browser asks the owner's permission; the phone's push address is saved on the server for this account.
 * Nothing else is sent: only the website year, free month and trial reminders (and a test on the owner's tap).
 */

type State = 'checking' | 'unsupported' | 'install' | 'denied' | 'off' | 'on'

/** base64url public key → the bytes PushManager.subscribe() takes. */
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

const sameKey = (a: ArrayBuffer | null | undefined, b: Uint8Array) => {
  if (!a || a.byteLength !== b.byteLength) return false
  const view = new Uint8Array(a)
  return view.every((value, i) => value === b[i])
}

function supported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

/** iPhone/iPad: notifications work only from the app added to the Home Screen. */
function needsInstall(): boolean {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as { standalone?: boolean }).standalone))
  return ios && !standalone
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration('/')
  return (await registration?.pushManager.getSubscription()) ?? null
}

export function PushReminders({ publicKey, savedEndpoints }: { publicKey: string; savedEndpoints: string[] }) {
  const { t } = useI18n()
  const toast = useToast()
  const [state, setState] = useState<State>('checking')
  const [endpoint, setEndpoint] = useState<string | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let cancelled = false
    void (async () => {
      let next: State
      let found: string | null = null
      if (!supported()) next = needsInstall() ? 'install' : 'unsupported'
      else if (Notification.permission === 'denied') next = 'denied'
      else {
        const subscription = await currentSubscription().catch(() => null)
        // On only when this phone is saved for this account (a phone used by another account shows "off").
        found = subscription && savedEndpoints.includes(subscription.endpoint) ? subscription.endpoint : null
        next = found ? 'on' : 'off'
      }
      if (!cancelled) {
        setEndpoint(found)
        setState(next)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [savedEndpoints])

  const turnOn = () =>
    startTransition(async () => {
      setError(null)
      try {
        const permission = await Notification.requestPermission()
        if (permission !== 'granted') {
          setState(permission === 'denied' ? 'denied' : 'off')
          return
        }
        const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
        await navigator.serviceWorker.ready
        const key = keyBytes(publicKey)
        let subscription = await registration.pushManager.getSubscription()
        // Made with other keys (the server's keys changed): start again.
        if (subscription && !sameKey(subscription.options.applicationServerKey, key)) {
          await subscription.unsubscribe()
          subscription = null
        }
        subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
        const result = await savePushSubscriptionAction(subscription.toJSON())
        if (!result.ok) {
          setError(result.error)
          return
        }
        setEndpoint(subscription.endpoint)
        setState('on')
        toast.success(t('push.turnedOn'))
      } catch {
        setError('push.error')
      }
    })

  const turnOff = () =>
    startTransition(async () => {
      setError(null)
      try {
        const subscription = await currentSubscription()
        const address = subscription?.endpoint ?? endpoint
        await subscription?.unsubscribe()
        if (address) {
          const result = await removePushSubscriptionAction({ endpoint: address })
          if (!result.ok) {
            setError(result.error)
            return
          }
        }
        setEndpoint(null)
        setState('off')
        toast.success(t('push.turnedOff'))
      } catch {
        setError('push.error')
      }
    })

  const sendTest = () =>
    startTransition(async () => {
      setError(null)
      if (!endpoint) return
      const result = await sendTestPushAction({ endpoint })
      if (result.ok) toast.success(t('push.testSent'))
      else {
        setError(result.error)
        if (result.error === 'push.testGone') {
          setEndpoint(null)
          setState('off')
        }
      }
    })

  return (
    <div className="flex flex-col gap-3" data-testid="push-reminders" data-state={state}>
      <p className="flex items-start gap-3">
        <BellRing aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
        <span>{t('push.hint')}</span>
      </p>
      {state === 'checking' && <p className="text-sm text-muted-foreground">{t('common.loading')}</p>}
      {state === 'unsupported' && <p className="text-sm text-muted-foreground">{t('push.unsupported')}</p>}
      {state === 'install' && <p className="text-sm text-muted-foreground">{t('push.install')}</p>}
      {state === 'denied' && <p className="text-sm text-muted-foreground">{t('push.denied')}</p>}
      {state === 'off' && (
        <>
          <p className="text-sm text-muted-foreground">{t('push.isOff')}</p>
          <Button type="button" onClick={turnOn} loading={pending} className="self-start">
            {t('push.on')}
          </Button>
        </>
      )}
      {state === 'on' && (
        <>
          <p className="text-sm font-semibold text-success">{t('push.isOn')}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={sendTest} loading={pending}>
              {t('push.test')}
            </Button>
            <Button type="button" variant="ghost" onClick={turnOff} disabled={pending}>
              {t('push.off')}
            </Button>
          </div>
        </>
      )}
      <FormError message={error ? t(error) : null} />
    </div>
  )
}
