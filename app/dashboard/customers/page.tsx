import { ArrowLeft, Send, ShieldCheck, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PickContacts } from '@/components/customers/pick-contacts'
import { ContactActions } from '@/components/publishing/contact-actions'
import { ContactForm } from '@/components/publishing/contact-form'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMERS_SEND_PATH } from '@/lib/config/customers'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'
import { cn } from '@/lib/utils/cn'
import { formatDate, intlLocale } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'My customers' }

/**
 * "माझे ग्राहक" (competitor features stage 3; Lite and Pro, owner's decision 2026-12-12): customers who agreed to get
 * the shop's offers on WhatsApp. Picked from the phone's contacts (with one consent tick) or added one by one; a
 * customer who says "नको" is marked so and never offered a send button again.
 */
export default async function CustomersPage() {
  const [{ business, profile }, mode, contacts] = await Promise.all([requireOnboardedBusiness(), getModeState(), listWhatsAppContacts()])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const active = contacts.filter((c) => !c.opted_out_at).length

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href="/dashboard/my-dukaan" className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t(mode.mode === 'LITE' ? 'nav.lite.shop' : 'nav.myDukaan')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('customers.title')}</h1>
        <p className="text-muted-foreground">{t('customers.help')}</p>
      </header>

      {active > 0 && (
        <Link href={CUSTOMERS_SEND_PATH} className={cn(buttonVariants({ variant: 'accent', size: 'xl' }), 'w-full rounded-2xl')}>
          <Send aria-hidden className="size-5" />
          {t('customers.sendOffer', { n: active })}
        </Link>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
        <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
        {t('customers.policy')}
      </p>

      <section aria-labelledby="pick-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="pick-title" className="font-display text-lg font-bold">
          {t('customers.pick.title')}
        </h2>
        <p className="text-sm text-muted-foreground">{t('customers.pick.help')}</p>
        <PickContacts businessName={business.business_name} />
      </section>

      <details className="group rounded-3xl border border-border bg-card p-4 shadow-card">
        <summary className="flex min-h-11 cursor-pointer list-none items-center font-display text-lg font-bold">{t('customers.addOne')}</summary>
        <div className="mt-3">
          <ContactForm businessName={business.business_name} />
        </div>
      </details>

      <section aria-labelledby="list-title" className="flex flex-col gap-2">
        <h2 id="list-title" className="font-display text-lg font-bold">
          {t('customers.list', { n: active })}
        </h2>
        {contacts.length === 0 ? (
          <EmptyState icon={Users} title={t('publishing.contacts.empty')} body={t('customers.emptyHelp')} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-card px-4">
            {contacts.map((contact) => (
              <li key={contact.id} className="flex flex-col gap-2 py-3" aria-label={contact.name ?? contact.phone_e164}>
                <div className="min-w-0">
                  <p className={cn('truncate font-semibold', contact.opted_out_at && 'text-muted-foreground line-through')}>{contact.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {contact.phone_e164} ·{' '}
                    {contact.opted_out_at
                      ? t('customers.saidNo')
                      : t('publishing.contacts.optedIn', { date: formatDate(contact.opt_in_at, locale) })}{' '}
                    · {t(`publishing.contacts.source.${contact.opt_in_source}` as MessageKey)}
                  </p>
                </div>
                <ContactActions contactId={contact.id} optedOut={Boolean(contact.opted_out_at)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
