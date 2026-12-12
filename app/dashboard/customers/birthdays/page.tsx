import { ArrowLeft, ArrowRight, Cake } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { BirthdayPicture, BirthdayWishes } from '@/components/customers/birthday-wishes'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { BIRTHDAY_UPCOMING_DAYS, CUSTOMERS_PATH } from '@/lib/config/customers'
import { birthdaysToday, birthdayWish, upcomingBirthdays } from '@/lib/customers/birthdays'
import { listBirthdayCustomers } from '@/lib/data/customers'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { footerLine } from '@/lib/ready/facts'
import { cn } from '@/lib/utils/cn'
import { formatDayKey, intlLocale, istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Customer birthdays' }

/**
 * "ग्राहकांचे वाढदिवस" (competitor features stage 4; Lite and Pro, owner's decisions 2026-12-12): today's birthdays
 * (India time) with a ready wish per customer, sent from the owner's own WhatsApp (wa.me; the app sends nothing), one
 * wish picture for everyone, and the next 7 days. Only customers who still want messages.
 */
export default async function BirthdaysPage() {
  const [{ business, profile }, customers] = await Promise.all([requireOnboardedBusiness(), listBirthdayCustomers()])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const language = pictureLanguage(business, profile)
  const pt = getTranslator(language)
  const todayKey = istDateKey(new Date())
  const today = birthdaysToday(customers, todayKey)
  const upcoming = upcomingBirthdays(customers, todayKey, BIRTHDAY_UPCOMING_DAYS)
  const brand = today.length > 0 ? await getReadyBrand() : null

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={CUSTOMERS_PATH} className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t('customers.title')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('customers.bday.title')}</h1>
        <p className="text-muted-foreground">{t('customers.bday.help')}</p>
      </header>

      {customers.length === 0 ? (
        <section className="flex flex-col gap-3">
          <EmptyState icon={Cake} title={t('customers.bday.emptyTitle')} body={t('customers.bday.emptyHelp', { edit: t('customers.edit.open') })} />
          <Link href={CUSTOMERS_PATH} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
            {t('customers.bday.toList')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </section>
      ) : (
        <>
          <section aria-labelledby="bday-today" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
            <h2 id="bday-today" className="flex items-center gap-2 font-display text-lg font-bold">
              <Cake aria-hidden className="size-5 shrink-0 text-primary" />
              {t('customers.bday.todayTitle')}
            </h2>
            {today.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('customers.bday.todayNone')}</p>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{t('customers.bday.howTo')}</p>
                <BirthdayWishes
                  today={todayKey}
                  customers={today.map((c) => ({ id: c.id, name: c.name, phone: c.phone, message: birthdayWish(pt, c.name, business.business_name) }))}
                />
              </>
            )}
          </section>

          {brand && (
            <section aria-labelledby="bday-picture" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
              <h2 id="bday-picture" className="font-display text-lg font-bold">
                {t('customers.bday.pictureTitle')}
              </h2>
              <p className="text-sm text-muted-foreground">{t('customers.bday.pictureHelp')}</p>
              <BirthdayPicture
                title={pt('customers.bday.picture.title')}
                line={pt('customers.bday.picture.line')}
                shopName={business.business_name}
                footerLine={footerLine(business, pt, language)}
                brand={brand}
              />
            </section>
          )}

          <section aria-labelledby="bday-upcoming" className="flex flex-col gap-2">
            <h2 id="bday-upcoming" className="font-display text-lg font-bold">
              {t('customers.bday.upcomingTitle', { n: BIRTHDAY_UPCOMING_DAYS })}
            </h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('customers.bday.upcomingNone', { n: BIRTHDAY_UPCOMING_DAYS })}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-card px-4">
                {upcoming.map(({ customer, date, inDays }) => (
                  <li key={customer.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                    <span className="min-w-0 truncate font-semibold">{customer.name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">{inDays === 1 ? t('customers.bday.tomorrow') : formatDayKey(date, locale)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
