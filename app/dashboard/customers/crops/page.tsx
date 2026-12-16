import { ArrowLeft, ArrowRight, CalendarDays, ClipboardList, Info, Send, Sprout, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { CropAddForm, CropRemoveButton } from '@/components/customers/crop-forms'
import { CropReminderList } from '@/components/customers/crop-reminders'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CROP_KINDS, CROP_PLAN_PATH, CROP_UPCOMING_DAYS, type CropKind } from '@/lib/config/crops'
import { CUSTOMERS_PATH } from '@/lib/config/customers'
import { addDays, cropReminderMessage, daysSinceSowing, dueReminders, upcomingReminders } from '@/lib/customers/crops'
import { offerText } from '@/lib/customers/offer'
import { listCropSteps, listCustomerCrops } from '@/lib/data/crops'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { formatDayKey, formatDayKeyWithYear, intlLocale, istDateKey } from '@/lib/utils/datetime'

export const metadata: Metadata = { title: 'Farmers and crops' }

/**
 * "शेतकरी आणि पिकं" (competitor features stage 29; Lite and Pro, every plan; owner's report 2026-12-15, features 26 and
 * 27): which crop each customer grows and the day it was sown or planted, and — from the shop's own reminder plan —
 * the reminders due today (and up to CROP_REMINDER_LATE_DAYS days late), each sent from the owner's own WhatsApp
 * through wa.me with the stop line, only to customers who still want messages. The app gives no farming advice: every
 * reminder line is the owner's own words. Nothing is sent by the app; no AI, no credits.
 */
export default async function CropsPage({ searchParams }: PageProps<'/dashboard/customers/crops'>) {
  const [{ business, profile }, contacts, crops, steps] = await Promise.all([requireOnboardedBusiness(), listWhatsAppContacts(), listCustomerCrops(), listCropSteps()])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const pt = getTranslator(pictureLanguage(business, profile))
  const todayKey = istDateKey(new Date())
  const params = await searchParams
  const byId = new Map(contacts.map((c) => [c.id, c]))
  const active = (id: string) => {
    const contact = byId.get(id)
    return contact && !contact.opted_out_at ? contact : null
  }
  const cropName = (crop: CropKind) => t(`crops.kind.${crop}`)
  const optOutLine = pt('customers.send.optOutLine')

  const due = dueReminders(crops, steps, todayKey).flatMap((reminder) => {
    const contact = active(reminder.crop.contactId)
    if (!contact) return []
    const late = daysSinceSowing(reminder.date, todayKey) ?? 0
    const body = cropReminderMessage(pt, { name: contact.name, crop: reminder.crop.crop, days: reminder.daysToday, line: reminder.step.message, shop: business.business_name })
    return [
      {
        key: reminder.key,
        name: contact.name ?? contact.phone_e164,
        phone: contact.phone_e164,
        title: t('crops.due.step', { crop: cropName(reminder.crop.crop), day: reminder.step.dayAfter }),
        late: late === 0 ? null : late === 1 ? t('crops.due.lateOne') : t('crops.due.late', { n: late }),
        message: offerText(body, optOutLine),
      },
    ]
  })
  const upcoming = upcomingReminders(crops, steps, todayKey).filter((r) => active(r.crop.contactId))
  const tomorrow = addDays(todayKey, 1)

  // Farmers: customers with at least one crop, by name; crops newest sowing first.
  const cropsByContact = new Map<string, typeof crops>()
  for (const crop of crops) cropsByContact.set(crop.contactId, [...(cropsByContact.get(crop.contactId) ?? []), crop])
  const farmers = [...cropsByContact.entries()]
    .flatMap(([contactId, list]) => {
      const contact = byId.get(contactId)
      return contact ? [{ contact, list }] : []
    })
    .sort((a, b) => (a.contact.name ?? a.contact.phone_e164).localeCompare(b.contact.name ?? b.contact.phone_e164, locale))
  const customerOptions = contacts
    .map((c) => ({ id: c.id, label: c.name ? `${c.name} · ${c.phone_e164}` : c.phone_e164 }))
    .sort((a, b) => a.label.localeCompare(b.label, locale))
  const preselect = typeof params.customer === 'string' && byId.has(params.customer) ? params.customer : undefined
  const cropOptions = CROP_KINDS.map((value) => ({ value, label: cropName(value) }))

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={CUSTOMERS_PATH} className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t('customers.title')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('crops.title')}</h1>
        <p className="text-muted-foreground">{t('crops.help')}</p>
        <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>{t('crops.noAdvice')}</span>
        </p>
      </header>

      {steps.length === 0 ? (
        <section aria-labelledby="crop-noplan" className="flex flex-col gap-3 rounded-3xl border border-accent/50 bg-accent-soft p-4 shadow-card">
          <h2 id="crop-noplan" className="flex items-center gap-2 font-display text-lg font-bold">
            <ClipboardList aria-hidden className="size-5 shrink-0 text-primary" />
            {t('crops.noPlan.title')}
          </h2>
          <p className="text-sm">{t('crops.noPlan.help')}</p>
          <Link href={CROP_PLAN_PATH} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
            {t('crops.planLink')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </section>
      ) : (
        <>
          <Link
            href={CROP_PLAN_PATH}
            className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-card transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ClipboardList aria-hidden className="size-6 shrink-0 text-primary" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">{t('crops.planLink')}</span>
              <span className="text-sm text-muted-foreground">{t('crops.planCount', { n: steps.length })}</span>
            </span>
            <ArrowRight aria-hidden className="size-5 shrink-0" />
          </Link>

          <section aria-labelledby="crop-due" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
            <h2 id="crop-due" className="flex items-center gap-2 font-display text-lg font-bold">
              <Send aria-hidden className="size-5 shrink-0 text-primary" />
              {t('crops.due.title')}
            </h2>
            {due.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('crops.due.none')}</p>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{t('crops.due.howTo')}</p>
                <CropReminderList items={due} />
              </>
            )}
          </section>

          {crops.length > 0 && (
            <section aria-labelledby="crop-upcoming" className="flex flex-col gap-2">
              <h2 id="crop-upcoming" className="flex items-center gap-2 font-display text-lg font-bold">
                <CalendarDays aria-hidden className="size-5 shrink-0 text-primary" />
                {t('crops.upcoming.title', { n: CROP_UPCOMING_DAYS })}
              </h2>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('crops.upcoming.none', { n: CROP_UPCOMING_DAYS })}</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-card px-4" data-testid="crop-upcoming">
                  {upcoming.map((r) => {
                    const contact = byId.get(r.crop.contactId)!
                    return (
                      <li key={r.key} className="flex min-h-14 items-center justify-between gap-3 py-2">
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{contact.name ?? contact.phone_e164}</span>
                          <span className="block text-sm text-muted-foreground">{t('crops.due.step', { crop: cropName(r.crop.crop), day: r.step.dayAfter })}</span>
                        </span>
                        <span className="shrink-0 text-sm text-muted-foreground">{r.date === tomorrow ? t('crops.upcoming.tomorrow') : formatDayKey(r.date, locale)}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )}
        </>
      )}

      <section id="add" aria-labelledby="crop-add" className="flex scroll-mt-20 flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="crop-add" className="flex items-center gap-2 font-display text-lg font-bold">
          <Sprout aria-hidden className="size-5 shrink-0 text-primary" />
          {t('crops.add.title')}
        </h2>
        {customerOptions.length === 0 ? (
          <>
            <p className="text-sm text-muted-foreground">{t('crops.add.noCustomers')}</p>
            <Link href={CUSTOMERS_PATH} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
              {t('crops.add.toCustomers')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </>
        ) : (
          <CropAddForm customers={customerOptions} crops={cropOptions} defaultContactId={preselect} />
        )}
      </section>

      <section aria-labelledby="crop-farmers" className="flex flex-col gap-2">
        <h2 id="crop-farmers" className="font-display text-lg font-bold">
          {t('crops.list.title', { n: farmers.length })}
        </h2>
        {farmers.length === 0 ? (
          <EmptyState icon={Users} title={t('crops.list.none')} body={t('crops.help')} />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-card px-4" data-testid="crop-farmers">
            {farmers.map(({ contact, list }) => {
              const name = contact.name ?? contact.phone_e164
              return (
                <li key={contact.id} className="flex flex-col gap-2 py-3" aria-label={name}>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{name}</p>
                    <p className="text-sm text-muted-foreground">{contact.opted_out_at ? t('crops.saidNo') : contact.phone_e164}</p>
                  </div>
                  <ul className="flex flex-col gap-1">
                    {list.map((crop) => {
                      const days = daysSinceSowing(crop.sownOn, todayKey) ?? 0
                      return (
                        <li key={crop.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted/40 px-3 py-1.5" data-testid="crop-line">
                          <span className="flex min-w-0 items-center gap-1.5 text-sm">
                            <Sprout aria-hidden className="size-4 shrink-0 text-primary" />
                            <span>
                              {days === 0
                                ? t('crops.sownToday', { crop: cropName(crop.crop) })
                                : t('crops.sownDays', { crop: cropName(crop.crop), days, date: formatDayKeyWithYear(crop.sownOn, locale) })}
                            </span>
                          </span>
                          <CropRemoveButton id={crop.id} label={t('crops.removeLabel', { crop: cropName(crop.crop), name })} />
                        </li>
                      )
                    })}
                  </ul>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
