import { ArrowLeft, CalendarCheck } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ComebackSender, type ComebackItem } from '@/components/customers/comeback-sender'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMER_AWAY_DAYS, CUSTOMERS_PATH } from '@/lib/config/customers'
import { comebackCustomers, comebackGreeting } from '@/lib/customers/comeback'
import { groupFilterFrom, UNGROUPED_PARAM } from '@/lib/customers/groups'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Come back message' }

/**
 * "परत या" message (competitor features stage 30, owner's choice 2026-12-16; report feature 19; Lite and Pro, every
 * plan): the customers who still want messages and have not come for CUSTOMER_AWAY_DAYS days or more (stage 28's
 * noted last visit), the shortest time away first, each with a ready message in the shop's post language. Worked out
 * on the server from the owner's own customers; sent one at a time from the owner's own WhatsApp. `?group=<name>`
 * (or `?ungrouped=1`) opens the list on one group. No AI, no credits, nothing stored on the server.
 */
export default async function ComebackPage({ searchParams }: PageProps<'/dashboard/customers/comeback'>) {
  const { business, profile } = await requireOnboardedBusiness()
  const contacts = await listWhatsAppContacts()
  const t = getTranslator(profile?.preferred_language)
  const pt = getTranslator(pictureLanguage(business, profile))
  const todayKey = istDateKey(new Date())
  const away = comebackCustomers(contacts, todayKey, profile?.preferred_language ?? 'mr')
  const customers: ComebackItem[] = away.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    group: c.group,
    away: true,
    note: t('comeback.daysAway', { n: c.days }),
    greeting: comebackGreeting(pt, c.greetName),
  }))
  const params = await searchParams
  const initialFilter = groupFilterFrom(
    params.group,
    customers.flatMap((c) => (c.group ? [c.group] : [])),
    params[UNGROUPED_PARAM],
  )

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={CUSTOMERS_PATH} className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t('customers.title')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('comeback.title')}</h1>
        <p className="text-muted-foreground">{t('comeback.help', { days: CUSTOMER_AWAY_DAYS })}</p>
      </header>
      {customers.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={t('comeback.emptyTitle', { days: CUSTOMER_AWAY_DAYS })}
          body={t('comeback.emptyHelp')}
          action={
            <Link href={`${CUSTOMERS_PATH}#list-title`} className={cn(buttonVariants({ size: 'lg' }), 'rounded-2xl')}>
              {t('comeback.openList')}
            </Link>
          }
        />
      ) : (
        <ComebackSender
          customers={customers}
          plainGreeting={comebackGreeting(pt, null)}
          shopName={business.business_name}
          optOutLine={pt('customers.send.optOutLine')}
          initialFilter={initialFilter}
        />
      )}
    </div>
  )
}
