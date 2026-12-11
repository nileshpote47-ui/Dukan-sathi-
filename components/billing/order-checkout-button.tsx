'use client'

import { CreditCard } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { completeMockOrder, confirmOrderCheckout, startOrderCheckout, type StartOrderResult } from '@/app/dashboard/billing/order-actions'
import { ActionError } from '@/components/billing/action-error'
import { Button, type ButtonSize, type ButtonVariant } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import type { ProductSlug } from '@/lib/config/billing'
import { BRAND_COLORS } from '@/lib/config/site'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { loadRazorpay } from './razorpay-checkout'

/*
 * One-time payment (Phase 10, Stage E): the Lite fee (Automatic setup) or one more website year. The server creates
 * the provider order with the price from the database; Razorpay Checkout collects the payment; the server verifies
 * the signature; the provider's signed "order.paid" webhook applies it. The page then waits for that (OrderWatcher).
 */

interface RazorpayOrderResponse {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

type Phase = 'idle' | 'starting' | 'checkout' | 'verifying'

export function OrderCheckoutButton({
  productSlug,
  label,
  priceLabel,
  returnTo,
  variant = 'primary',
  size = 'xl',
}: {
  productSlug: ProductSlug
  label: string
  priceLabel: string
  /** Where to go after a verified payment; `?paid=<product>` is added so the page waits for the webhook. */
  returnTo: string
  variant?: ButtonVariant
  size?: ButtonSize
}) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const busy = useRef(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<MessageKey | null>(null)
  const [mock, setMock] = useState<StartOrderResult | null>(null)

  const finish = () => {
    busy.current = false
    setPhase('idle')
  }

  async function verify(session: StartOrderResult, response: RazorpayOrderResponse) {
    setPhase('verifying')
    // The order id comes from our server, never from the checkout response (Razorpay docs).
    const result = await confirmOrderCheckout({ paymentId: response.razorpay_payment_id, orderId: session.orderId, signature: response.razorpay_signature })
    finish()
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success(t('billing.paymentVerified'))
    router.push(`${returnTo}${returnTo.includes('?') ? '&' : '?'}paid=${productSlug}`)
    router.refresh()
  }

  async function start() {
    if (busy.current) return
    busy.current = true
    setError(null)
    setPhase('starting')
    const result = await startOrderCheckout(productSlug)
    if (!result.ok || !result.data) {
      setError(result.ok ? 'billing.error.provider' : result.error)
      finish()
      return
    }
    const session = result.data
    if (session.provider === 'mock') {
      setMock(session)
      setPhase('checkout')
      return
    }
    try {
      await loadRazorpay()
    } catch {
      setError('billing.error.checkoutLoad')
      finish()
      return
    }
    const checkout = new window.Razorpay!({
      key: session.keyId,
      order_id: session.orderId,
      amount: session.amountPaise,
      currency: session.currency,
      name: 'Dukaan Sathi',
      description: t(`billing.product.${productSlug}`),
      prefill: session.prefill,
      theme: { color: BRAND_COLORS.green },
      handler: (response: RazorpayOrderResponse) => void verify(session, response),
      modal: {
        ondismiss: () => {
          if (busy.current) {
            finish()
            toast.error(t('billing.paymentCancelled'))
          }
        },
      },
    })
    checkout.on('payment.failed', () => setError('billing.paymentFailed'))
    setPhase('checkout')
    checkout.open()
  }

  async function mockOutcome(outcome: 'success' | 'failure') {
    if (!mock) return
    const session = mock
    setMock(null)
    const result = await completeMockOrder({ orderId: session.orderId, outcome })
    if (!result.ok || !result.data) {
      setError(result.ok ? 'billing.error.provider' : result.error)
      finish()
      return
    }
    await verify(session, { razorpay_payment_id: result.data.paymentId, razorpay_order_id: result.data.orderId, razorpay_signature: result.data.signature })
  }

  const busyLabel: Partial<Record<Phase, MessageKey>> = {
    starting: 'billing.checkoutStarting',
    checkout: 'billing.paymentPending',
    verifying: 'billing.paymentVerifying',
  }
  const busyKey = busyLabel[phase]

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" variant={variant} size={size} fullWidth className="rounded-2xl" onClick={start} loading={phase !== 'idle'}>
        {!busyKey && <CreditCard aria-hidden className="size-5" />}
        {busyKey ? t(busyKey) : label}
      </Button>
      <ActionError messageKey={error} />
      <Dialog
        open={mock !== null}
        onClose={() => {
          setMock(null)
          finish()
          toast.error(t('billing.paymentCancelled'))
        }}
        title={t('billing.mockTitle')}
        description={t('billing.mockBody', { price: priceLabel })}
        closeLabel={t('common.close')}
      >
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => void mockOutcome('failure')}>
            {t('billing.mockFail')}
          </Button>
          <Button type="button" onClick={() => void mockOutcome('success')}>
            {t('billing.mockPay', { price: priceLabel })}
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
