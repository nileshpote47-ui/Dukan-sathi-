/*
 * Razorpay Checkout (checkout.js) loader and types, shared by the plan (subscription) and one-time (order)
 * buttons. Browser-only; the server creates the subscription or order and verifies the signature afterwards.
 */

export interface RazorpayInstance {
  open(): void
  on(event: 'payment.failed', handler: (response: { error?: { description?: string } }) => void): void
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance
  }
}

const CHECKOUT_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js'

export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${CHECKOUT_SCRIPT}"]`)
    const script = existing ?? document.createElement('script')
    script.addEventListener('load', () => resolve())
    script.addEventListener('error', () => reject(new Error('Checkout failed to load')))
    if (!existing) {
      script.src = CHECKOUT_SCRIPT
      script.async = true
      document.body.appendChild(script)
    }
  })
}
