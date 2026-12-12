import 'server-only'
import { ArrowRight, Users } from 'lucide-react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { CUSTOMERS_PATH, CUSTOMERS_SEND_PATH } from '@/lib/config/customers'
import { countActiveCustomers } from '@/lib/data/customers'
import type { Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

/** The Home card "ग्राहकांना ऑफर पाठवा" (competitor features stage 3; Lite and Pro Home). */
export async function CustomersHomeCard({ t }: { t: Translate }) {
  const count = await countActiveCustomers()
  return (
    <section aria-labelledby="customers-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Users className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="customers-title" className="font-display text-lg leading-snug font-bold">
            {t('customers.home.title')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{count > 0 ? t('customers.home.body', { n: count }) : t('customers.home.empty')}</p>
        </div>
      </div>
      <Link href={count > 0 ? CUSTOMERS_SEND_PATH : CUSTOMERS_PATH} className={cn(buttonVariants({ variant: count > 0 ? 'primary' : 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
        {count > 0 ? t('customers.home.send') : t('customers.add')}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </section>
  )
}
