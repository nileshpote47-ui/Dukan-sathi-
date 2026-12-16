import { AlertTriangle, ArrowRight, Bot, CalendarHeart, Gift, Heart, ImageOff, MessageSquare, Pencil, Plus, Send, Tag, ShoppingBag, type LucideIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { IdeaActions } from '@/components/home/idea-actions'
import { RenewalCards } from '@/components/billing/renewal-cards'
import { LiteHome } from '@/components/lite/lite-home'
import { PublishSheet } from '@/components/publishing/publish-sheet'
import { BirthdaysHomeCard } from '@/components/customers/birthdays-home-card'
import { CropRemindersHomeCard } from '@/components/customers/crop-reminders-home-card'
import { FestivalOfferHomeCard } from '@/components/customers/festival-offer-home-card'
import { LocalEventOfferHomeCard } from '@/components/customers/local-event-home-card'
import { DailyPostLink } from '@/components/home/daily-post-link'
import { CustomersHomeCard } from '@/components/customers/customers-home-card'
import { ReadyHomeCard } from '@/components/ready/ready-tiles'
import { StatusShareButton } from '@/components/publishing/status-share-button'
import type { PublishMediaOption } from '@/lib/data/publish-options'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { exampleGroupFor } from '@/lib/config/category-examples'
import { getBillingOverview } from '@/lib/data/billing'
import { getContentItem } from '@/lib/data/content'
import { getTodaysReadyPost, type ReadyPostKind } from '@/lib/data/home'
import { getNextFreeSlot } from '@/lib/data/posting-slots'
import { getPublishOptions } from '@/lib/data/publish-options'
import { getWeeklyProgress } from '@/lib/data/progress'
import { countPendingAutopilot } from '@/lib/data/autopilot'
import { getAttentionSummary } from '@/lib/data/publishing'
import { getRenewals } from '@/lib/data/renewals'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { presentIdeas } from '@/lib/ideas/present'
import { ideasForToday } from '@/lib/ideas/today'
import { cn } from '@/lib/utils/cn'
import { intlLocale, istDateKey } from '@/lib/utils/datetime'
import { greetingKey } from '@/lib/utils/greeting'
import { trialDaysLeft } from '@/lib/billing/state'
import { getModeState } from '@/lib/modes/mode'
import { isAIConfigured } from '@/services/ai/provider'

export const metadata: Metadata = { title: 'Home' }

const KIND_ICONS: Record<ReadyPostKind, LucideIcon> = { festival: CalendarHeart, offer: Tag, product: ShoppingBag }

/**
 * Home (dashboard redesign, owner's request 2026-12-06): today's ready post with "Post now" and "Edit",
 * and this week's real numbers. Making new posts happens on Create.
 */
/** WhatsApp Status: a reel goes as its video, other posts with their newest picture (same as the publish sheet). */
const statusMediaFor = (media: PublishMediaOption[]) => media.find((m) => m.kind === 'video') ?? media[0] ?? null

export default async function HomePage() {
  const [{ business, profile }, mode] = await Promise.all([requireOnboardedBusiness(), getModeState()])
  // Lite (Phase 10, Stage C): "माझा सेटअप" — one next step and today's post.
  if (mode.mode === 'LITE') return <LiteHome business={business} profile={profile} />
  const now = new Date()
  const [ready, week, billing, autopilotPending, attention, renewals] = await Promise.all([
    getTodaysReadyPost(now),
    getWeeklyProgress(now),
    getBillingOverview(),
    countPendingAutopilot(),
    getAttentionSummary(),
    getRenewals(),
  ])
  // "Post now" opens the publish sheet: what it can post with, and the next free weekly slot.
  const readyItem = ready ? await getContentItem(ready.id) : null
  const [publish, nextSlot] = readyItem
    ? await Promise.all([getPublishOptions(readyItem, { name: business.business_name, phone: business.phone }), getNextFreeSlot(now)])
    : [null, null]
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const aiUsage = billing.usage.find((row) => row.feature_key === 'ai_text_generation')
  const contentLanguage: LanguageCode = [business.content_language, profile?.preferred_language].find(
    (code): code is LanguageCode => Boolean(code && isLanguageCode(code)),
  ) ?? DEFAULT_LANGUAGE
  // Festivals first: the first idea is the one shown when there is no ready post.
  const idea = ready ? null : (presentIdeas(ideasForToday(istDateKey(now), exampleGroupFor(business.business_category)), t)[0] ?? null)
  const ideaKind: ReadyPostKind = idea?.festival ? 'festival' : idea?.type === 'OFFER' ? 'offer' : 'product'
  const kind = ready?.kind ?? ideaKind
  const KindIcon = KIND_ICONS[kind]
  const today = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(now)
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' })

  const stats: { key: MessageKey; value: number | null; icon: LucideIcon }[] = [
    { key: 'home.stats.posts', value: week.published, icon: Send },
    { key: 'home.stats.likes', value: week.likes, icon: Heart },
    { key: 'home.stats.comments', value: week.comments, icon: MessageSquare },
  ]

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-sm text-muted-foreground">{today}</p>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {t(greetingKey().replace('greeting.', 'greetingShort.') as MessageKey)}, <span className="text-primary">{business.business_name}</span>
        </h1>
      </header>

      {/* Today's ready post */}
      <section aria-labelledby="today-title" className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <div className="flex items-center justify-between gap-3 bg-brand px-4 py-3 text-brand-foreground">
          <h2 id="today-title" className="font-display text-lg font-bold">
            {t(ready ? 'home.todayReady' : 'home.todayIdea')}
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-accent gradient-accent px-3 py-1 text-xs font-bold text-accent-ink">
            <KindIcon aria-hidden className="size-3.5" />
            {t(`home.kind.${kind}` as MessageKey)}
          </span>
        </div>

        {ready ? (
          <div className="flex flex-col gap-4 p-4">
            <div className="flex gap-4">
              <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-muted sm:size-32">
                {ready.pictureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- short-lived signed link from storage
                  <img src={ready.pictureUrl} alt="" className="size-full object-cover" />
                ) : (
                  <ImageOff aria-hidden className="size-7 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg leading-snug font-bold">{ready.title}</p>
                <p className="mt-1 line-clamp-4 text-sm whitespace-pre-line text-muted-foreground">{ready.text}</p>
              </div>
            </div>
            {/* Post now gets the wider column so "आता पोस्ट करा" stays on one line on a phone. */}
            <div className="grid grid-cols-[3fr_2fr] gap-3">
              {readyItem && publish ? (
                <PublishSheet
                  contentId={readyItem.id}
                  title={readyItem.title}
                  status={readyItem.status}
                  accounts={publish.accounts}
                  media={publish.media}
                  captions={publish.sheetCaptions}
                  publishedAccountIds={publish.publishedAccountIds}
                  credits={publish.credits}
                  maxAccounts={publish.maxAccounts}
                  nextSlot={nextSlot}
                  triggerLabel={t('home.postNow')}
                  triggerClassName="w-full rounded-2xl px-3 whitespace-nowrap"
                />
              ) : (
                <Link href={`/dashboard/content/${ready.id}/publish`} className={cn(buttonVariants({ variant: 'accent', size: 'lg' }), 'w-full rounded-2xl px-3 whitespace-nowrap')}>
                  <Send aria-hidden className="size-5" />
                  {t('home.postNow')}
                </Link>
              )}
              <Link href={`/dashboard/content/${ready.id}`} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl px-3 whitespace-nowrap')}>
                <Pencil aria-hidden className="size-5" />
                {t('common.edit')}
              </Link>
            </div>
            {readyItem && publish && statusMediaFor(publish.media) && (
              <StatusShareButton media={statusMediaFor(publish.media)!} title={readyItem.title} text={publish.sheetCaptions.WHATSAPP} />
            )}
          </div>
        ) : idea ? (
          <div className="flex flex-col gap-4 p-4">
            <div>
              <p className="font-display text-lg leading-snug font-bold">{idea.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{idea.brief}</p>
              <p className="mt-2 text-xs text-muted-foreground">{idea.badge}</p>
            </div>
            <IdeaActions
              brief={idea.brief}
              type={idea.type}
              language={contentLanguage}
              aiReady={isAIConfigured()}
              outOfUses={aiUsage ? aiUsage.remaining <= 0 : false}
            />
          </div>
        ) : null}
        <DailyPostLink t={t} hour={profile?.daily_post_hour} />
      </section>

      {/* Free trial (competitor feature list, stage 1): how long is left, and that nothing will be charged. */}
      {/* On the trial's reminder days (2 days before, last day) the reminder card below says it instead. */}
      {billing.state === 'trial' && !renewals.trial && (
        <Link
          href="/dashboard/billing#plans"
          className="flex min-h-14 items-center gap-3 rounded-2xl border border-success/30 bg-success-soft px-4 py-3 font-semibold transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Gift aria-hidden className="size-6 shrink-0 text-success" />
          <span className="flex-1">{t('home.trial', { plan: billing.currentPlan.name, n: trialDaysLeft(billing.current?.current_period_end ?? null) })}</span>
          <ArrowRight aria-hidden className="size-5 text-success" />
        </Link>
      )}

      <RenewalCards renewals={renewals} t={t} locale={locale} />

      {autopilotPending > 0 && (
        <Link
          href="/dashboard/autopilot"
          className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-primary bg-primary-soft px-4 py-3 font-semibold transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Bot aria-hidden className="size-6 shrink-0 text-primary" />
          <span className="flex-1">{t('dashboard.autopilotReady', { n: autopilotPending })}</span>
          <ArrowRight aria-hidden className="size-5 text-primary" />
        </Link>
      )}

      {attention.failedJobs > 0 && (
        <Link
          href="/dashboard/publishing?tab=failed"
          className="flex min-h-14 items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive-soft px-4 py-3 font-semibold text-destructive transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <AlertTriangle aria-hidden className="size-6 shrink-0" />
          <span className="flex-1">{t('home.failed', { n: attention.failedJobs })}</span>
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      )}

      {/* Competitor features stage 5: festival offer, from 7 days before a festival (no credits). */}
      <FestivalOfferHomeCard t={t} category={business.business_category} />
      {/* Competitor features stage 32: the shop's own local fair or festival, from 7 days before until its last day. */}
      <LocalEventOfferHomeCard t={t} />

      {/* Competitor features stage 4: customers' birthdays today (shown only on the day). */}
      <BirthdaysHomeCard t={t} />
      {/* Competitor features stage 29: crop reminders from the shop's own plan, due today (no credits). */}
      <CropRemindersHomeCard t={t} />

      {/* Competitor features stage 2: rate card, visiting card, greetings, review message (no credits). */}
      <ReadyHomeCard t={t} />

      {/* Competitor features stage 3: offers to the shop's customers, one by one on WhatsApp (no credits). */}
      <CustomersHomeCard t={t} />

      {/* This week: real numbers only. */}
      <section aria-labelledby="week-title" className="rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="week-title" className="font-display text-lg font-bold">
            {t('progress.title')}
          </h2>
          <Link href="/dashboard/publishing?tab=published" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline">
            {t('home.allPosts')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {stats.map(({ key, value, icon: Icon }) => (
            <li key={key} className="flex flex-col items-center gap-1 rounded-2xl bg-muted/60 px-2 py-3 text-center">
              <Icon aria-hidden className="size-5 text-primary" />
              <span className="font-display text-2xl font-bold tabular-nums">{value ?? '–'}</span>
              <span className="text-xs text-muted-foreground">{t(key)}</span>
            </li>
          ))}
        </ul>
        <ol className="mt-3 grid grid-cols-7 gap-1" aria-label={t('progress.summary', { created: week.created, published: week.published })}>
          {week.days.map((day) => (
            <li key={day.key} className="flex flex-col items-center gap-1">
              <span
                aria-hidden
                className={cn(
                  'size-2.5 rounded-full',
                  day.made ? 'bg-primary' : day.future ? 'border border-dashed border-border' : 'bg-border',
                  day.today && 'ring-2 ring-accent ring-offset-1 ring-offset-card',
                )}
              />
              <span aria-hidden className={cn('text-[11px]', day.today ? 'font-bold' : 'text-muted-foreground')}>
                {weekday.format(new Date(`${day.key}T00:00:00Z`))}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-muted-foreground">{t('home.reachSoon')}</p>
      </section>

      <Link href="/dashboard/create" className={cn(buttonVariants({ size: 'lg' }), 'w-full rounded-2xl')}>
        <Plus aria-hidden className="size-5" />
        {t('home.newPost')}
      </Link>
    </div>
  )
}
