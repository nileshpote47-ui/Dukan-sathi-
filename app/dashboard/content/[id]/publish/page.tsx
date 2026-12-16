import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { GoPublishButton } from '@/components/content/go-publish-button'
import { PageHeader } from '@/components/layout/page-header'
import { PublishForm } from '@/components/publishing/publish-form'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { PUBLISHABLE_STATUSES, type ContentStatus } from '@/lib/config/content'
import { getContentItem } from '@/lib/data/content'
import { getPublishOptions } from '@/lib/data/publish-options'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getTranslator } from '@/lib/i18n'
import { isSchedulableDate } from '@/lib/publishing/compose'
import { defaultScheduleOn, istInputToIso, isoToIstInput } from '@/lib/utils/datetime'
import { generatedCopySchema, hasGeneratedCopy } from '@/services/ai/output'
import { proOnly } from '@/components/modes/pro-gate'

export const metadata: Metadata = { title: 'Publish' }

export default async function PublishPage({ params, searchParams }: PageProps<'/dashboard/content/[id]/publish'>) {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const [{ id }, query] = await Promise.all([params, searchParams])
  const [{ business, profile }, item] = await Promise.all([requireOnboardedBusiness(), getContentItem(id)])
  if (!item) notFound()
  const t = getTranslator(profile?.preferred_language)

  // Opened from a calendar day (?date=YYYY-MM-DD, today or later; &time=HH:MM from a weekly posting slot):
  // schedule on that day, then return to it (the week view when it came from there).
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
  const rawDate = one(query.date)
  const rawTime = one(query.time)
  const slotInput = rawDate && rawTime && /^([01]\d|2[0-3]):[0-5]\d$/.test(rawTime) ? `${rawDate}T${rawTime}` : null
  const slotIso = slotInput ? istInputToIso(slotInput) : null
  const plannedFor = rawDate ? (slotIso && isSchedulableDate(slotIso) ? slotInput : defaultScheduleOn(rawDate)) : null
  const calendarHref = plannedFor
    ? one(query.view) === 'week'
      ? `/dashboard/calendar?week=${rawDate}&day=${rawDate}#day`
      : `/dashboard/calendar?month=${rawDate!.slice(0, 7)}&day=${rawDate}#day`
    : null

  const back = (
    <Link
      href={calendarHref ?? `/dashboard/content/${item.id}`}
      className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {calendarHref ? t('calendar.back') : item.title}
    </Link>
  )

  if (!PUBLISHABLE_STATUSES.includes(item.status as ContentStatus)) {
    return (
      <>
        {back}
        <PageHeader title={t('publishing.form.title', { title: item.title })} />
        <Card className="flex flex-col gap-3">
          <p>{t('publishing.error.contentNotReady')}</p>
          {/* A draft is one tap away (stage 34): marked ready on the owner's tap, then the form shows here. */}
          {item.status === 'DRAFT' && <GoPublishButton contentId={item.id} status={item.status} label={t('publishing.form.markReadyGo')} refresh />}
          <Link href={`/dashboard/content/${item.id}`} className={buttonVariants({ variant: item.status === 'DRAFT' ? 'secondary' : 'primary' })}>
            {t('common.back')}
          </Link>
        </Card>
      </>
    )
  }

  const parsed = generatedCopySchema.safeParse(item.generated_copy ?? undefined)
  const copy = item.generated_copy && parsed.success && hasGeneratedCopy(parsed.data) ? parsed.data : null
  const [options, contacts] = await Promise.all([getPublishOptions(item, { name: business.business_name, phone: business.phone }), listWhatsAppContacts()])
  const scheduled = plannedFor ?? (item.scheduled_for && isSchedulableDate(item.scheduled_for) ? isoToIstInput(item.scheduled_for) : '')

  return (
    <>
      {back}
      <PageHeader title={t('publishing.form.title', { title: item.title })} description={t('publishing.form.subtitle')} />
      <PublishForm
        contentId={item.id}
        accounts={options.accounts}
        captions={options.captions}
        media={options.media}
        contacts={contacts.filter((c) => !c.opted_out_at).map((c) => ({ id: c.id, name: c.name ?? c.phone_e164, phone: c.phone_e164 }))}
        publishedAccountIds={options.publishedAccountIds}
        credits={options.credits}
        maxAccounts={options.maxAccounts}
        planName={options.planName}
        defaultSchedule={scheduled}
        doneHref={calendarHref}
        businessName={business.business_name}
        whatsappDefaults={[copy?.short_text || item.offer_text || item.product_name || item.title, business.village || business.district || business.business_name]}
      />
    </>
  )
}
