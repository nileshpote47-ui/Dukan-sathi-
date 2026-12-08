import { Clock, FileText, Languages, MapPin, Package, Pencil, Phone, Plus, Wrench, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { isBusinessCategory } from '@/lib/config/categories'
import { CATEGORY_ICONS } from '@/lib/config/category-icons'
import { LANGUAGES } from '@/lib/config/languages'
import { WEEKDAYS } from '@/lib/config/opening-hours'
import type { ProfileStep } from '@/lib/config/profile-steps'
import type { MessageKey, Translate } from '@/lib/i18n'
import { stepHref, type ProfileReturnTo } from '@/lib/profile/journey'
import { formatLocation } from '@/lib/utils/business'
import { formatClock } from '@/lib/utils/datetime'
import { weeklyHoursSchema } from '@/lib/validation/profile'
import type { Tables } from '@/types/database'
import type { OfferingView } from './offerings-step'

interface ProfileSummaryProps {
  business: Tables<'businesses'>
  language: string | null
  logoUrl: string | null
  offerings: OfferingView[]
  /** Where "बदला" comes back to: the preview screen or My Dukaan. */
  returnTo: ProfileReturnTo
  t: Translate
  /** Intl locale for times ("सकाळ ९:००"). */
  intl: string
}

const SHOWN_OFFERINGS = 6

/**
 * "तुमची डिजिटल ओळख": the shop as customers will see it, built only from what the owner saved. Every part has
 * "बदला" (or "टाका" when it is still empty), which opens that one question and comes back here.
 */
export function ProfileSummary({ business, language, logoUrl, offerings, returnTo, t, intl }: ProfileSummaryProps) {
  const change = (step: ProfileStep, label: string, filled = true) => (
    <Link
      href={stepHref(step, returnTo)}
      className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'shrink-0 text-primary' })}
      aria-label={`${filled ? t('common.change') : t('profile.preview.add')}: ${label}`}
    >
      {filled ? <Pencil aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4" />}
      {filled ? t('common.change') : t('profile.preview.add')}
    </Link>
  )
  const category = isBusinessCategory(business.business_category) ? business.business_category : 'other'
  const CategoryIcon = CATEGORY_ICONS[category]
  const weekly = weeklyHoursSchema.safeParse(business.opening_hours_weekly)
  const languageLabel = LANGUAGES.find((l) => l.code === (business.content_language ?? language))?.nativeLabel ?? null
  const place = formatLocation(business)

  return (
    <div className="flex flex-col gap-3">
      <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <div className="gradient-primary h-16" aria-hidden />
        <div className="-mt-10 flex flex-col gap-3 px-4 pb-4">
          <div className="flex items-end justify-between gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
              <img src={logoUrl} alt={t('profile.photo.alt')} className="size-20 rounded-2xl border-4 border-card bg-card object-cover shadow-card" />
            ) : (
              <span aria-hidden className="flex size-20 items-center justify-center rounded-2xl border-4 border-card bg-primary-soft text-primary shadow-card">
                <CategoryIcon className="size-9" />
              </span>
            )}
            {change('photo', t('profile.preview.photo'), Boolean(logoUrl))}
          </div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="min-w-0 font-display text-2xl leading-snug font-bold break-words">{business.business_name}</h2>
            {change('name', t('field.businessName'))}
          </div>
          <div className="-mt-2 flex items-center justify-between gap-2">
            <p className="inline-flex min-w-0 items-center gap-1.5 text-base text-muted-foreground">
              <CategoryIcon aria-hidden className="size-4 shrink-0" />
              {t(`category.${category}` as MessageKey)}
            </p>
            {change('category', t('field.category'))}
          </div>
        </div>
      </article>

      <Section icon={FileText} title={t('profile.preview.about')} action={change('description', t('profile.preview.about'), Boolean(business.description?.trim()))}>
        {business.description?.trim() ? <p className="text-base whitespace-pre-line">{business.description}</p> : <Empty t={t} />}
      </Section>

      <Section icon={Phone} title={t('profile.preview.contact')} action={change('contact', t('profile.preview.contact'), Boolean(business.phone))}>
        {business.phone ? (
          <dl className="grid gap-1 text-base">
            <Row label={t('field.phone')} value={business.phone} />
            {business.whatsapp_number && <Row label={t('field.whatsapp')} value={business.whatsapp_number} />}
          </dl>
        ) : (
          <Empty t={t} />
        )}
      </Section>

      <Section icon={MapPin} title={t('profile.preview.address')} action={change('address', t('profile.preview.address'), Boolean(place))}>
        {place ? (
          <p className="text-base">
            {business.address_line && <span className="block">{business.address_line}</span>}
            {place}
          </p>
        ) : (
          <Empty t={t} />
        )}
      </Section>

      <Section
        icon={Clock}
        title={t('profile.preview.hours')}
        action={change('hours', t('profile.preview.hours'), weekly.success || Boolean(business.opening_hours?.trim()))}
      >
        {weekly.success ? (
          <dl className="grid gap-1 text-base">
            {WEEKDAYS.map((day, index) => {
              const hours = weekly.data[day]
              return (
                <Row
                  key={day}
                  label={t(`calendar.weekday.${index}` as MessageKey)}
                  value={hours ? `${formatClock(hours.open, intl)} – ${formatClock(hours.close, intl)}` : t('profile.hours.closed')}
                />
              )
            })}
          </dl>
        ) : business.opening_hours?.trim() ? (
          <p className="text-base">{business.opening_hours}</p>
        ) : (
          <Empty t={t} />
        )}
      </Section>

      <Section icon={Package} title={t('profile.preview.offerings')} action={change('offerings', t('profile.preview.offerings'), offerings.length > 0)}>
        {offerings.length ? (
          <ul className="flex flex-wrap gap-2">
            {offerings.slice(0, SHOWN_OFFERINGS).map((item) => {
              const Icon = item.kind === 'SERVICE' ? Wrench : Package
              return (
                <li key={item.id} className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-background py-1 pr-3 pl-1">
                  {item.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                    <img src={item.photoUrl} alt="" className="size-8 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
                      <Icon className="size-4" />
                    </span>
                  )}
                  <span className="truncate text-sm font-medium">
                    {item.name}
                    {item.priceText ? <span className="text-muted-foreground"> · {item.priceText}</span> : null}
                  </span>
                </li>
              )
            })}
            {offerings.length > SHOWN_OFFERINGS && (
              <li className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-sm font-medium">
                {t('profile.preview.more', { count: offerings.length - SHOWN_OFFERINGS })}
              </li>
            )}
          </ul>
        ) : (
          <Empty t={t} />
        )}
      </Section>

      <Section icon={Languages} title={t('profile.preview.language')} action={change('language', t('profile.preview.language'), Boolean(languageLabel))}>
        {languageLabel ? <p className="text-base">{languageLabel}</p> : <Empty t={t} />}
      </Section>
    </div>
  )
}

function Section({ icon: Icon, title, action, children }: { icon: LucideIcon; title: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 font-semibold">
          <Icon aria-hidden className="size-5 text-primary" />
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  )
}

function Empty({ t }: { t: Translate }) {
  return <p className="text-base text-muted-foreground">{t('common.notAdded')}</p>
}
