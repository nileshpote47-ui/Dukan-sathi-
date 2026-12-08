import { Mail, Smartphone } from 'lucide-react'
import Link from 'next/link'
import type { Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

export type SignInMethod = 'phone' | 'email'

/** `?with=email` picks email; mobile is the default once it is available (master prompt section 5). */
export function signInMethod(withParam: unknown, phoneReady: boolean): SignInMethod {
  return phoneReady && withParam !== 'email' ? 'phone' : 'email'
}

/** The two big choices at the top of log in / sign up: "मोबाईल नंबरने" first, then "ई-मेलने". */
export function SignInMethods({
  t,
  base,
  current,
  phoneReady,
  next,
}: {
  t: Translate
  base: '/login' | '/signup'
  current: SignInMethod
  phoneReady: boolean
  next?: string
}) {
  const href = (method: SignInMethod) => {
    const params = new URLSearchParams()
    if (method === 'email') params.set('with', 'email')
    if (next) params.set('next', next)
    const query = params.toString()
    return query ? `${base}?${query}` : base
  }
  const item = 'flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2 text-center text-base font-semibold'
  const options = [
    { method: 'phone' as const, icon: Smartphone, label: t('auth.method.phone'), available: phoneReady },
    { method: 'email' as const, icon: Mail, label: t('auth.method.email'), available: true },
  ]

  return (
    <nav aria-label={t('auth.method.label')} className="mt-5 grid grid-cols-2 gap-2">
      {options.map(({ method, icon: Icon, label, available }) => {
        const active = current === method
        if (!available) {
          return (
            <div key={method} aria-disabled="true" className={cn(item, 'border-dashed border-border text-muted-foreground')}>
              <span className="inline-flex items-center gap-1.5">
                <Icon aria-hidden className="size-5" />
                {label}
              </span>
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-ink">{t('common.comingSoon')}</span>
            </div>
          )
        }
        return (
          <Link
            key={method}
            href={href(method)}
            aria-current={active ? 'page' : undefined}
            replace
            scroll={false}
            className={cn(
              item,
              active ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-card text-foreground hover:border-primary/50',
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <Icon aria-hidden className="size-5" />
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
