import 'server-only'
import { ArrowRight, CalendarHeart, CheckCircle2, ChevronRight, Globe, ImageOff, PartyPopper, ShoppingBag, Store, Tag, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { RenewalCards } from '@/components/billing/renewal-cards'
import { IdeaActions } from '@/components/home/idea-actions'
import { SharePostActions } from '@/components/lite/share-post-actions'
import { StatusShareButton } from '@/components/publishing/status-share-button'
import { BirthdaysHomeCard } from '@/components/customers/birthdays-home-card'
import { CropRemindersHomeCard } from '@/components/customers/crop-reminders-home-card'
import { FestivalOfferHomeCard } from '@/components/customers/festival-offer-home-card'
import { LocalEventOfferHomeCard } from '@/components/customers/local-event-home-card'
import { DailyPostLink } from '@/components/home/daily-post-link'
import { CustomersHomeCard } from '@/components/customers/customers-home-card'
import { ReadyHomeCard } from '@/components/ready/ready-tiles'
import { SetupCount, SetupNext } from '@/components/setup/setup-journey'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { exampleGroupFor } from '@/lib/config/category-examples'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { getBillingOverview } from '@/lib/data/billing'
import { getTodaysReadyPost, type ReadyPostKind } from '@/lib/data/home'
import { countOfferings } from '@/lib/data/offerings'
import { getRenewals } from '@/lib/data/renewals'
import { getSetupState } from '@/lib/data/setup'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { presentIdeas } from '@/lib/ideas/present'
import { ideasForToday } from '@/lib/ideas/today'
import { profileProgress } from '@/lib/profile/progress'
import { cn } from '@/lib/utils/cn'
import { intlLocale, istDateKey } from '@/lib/utils/datetime'
import { greetingKey } from '@/lib/utils/greeting'
import { isAIConfigured } from '@/services/ai/provider'
import type { Tables } from '@/types/database'

const KIND_ICONS: Record<ReadyPostKind, LucideIcon> = { festival: CalendarHeart, offer: Tag, product: ShoppingBag }

/**
 * Lite home, "माझा सेटअप" (Phase 10, Stages C–D; master prompt 6–7): a greeting, ONE next step under
 * "आता हे करूया" (the profile, then the setup journey's next step with its true status), and the simple
 * "आजची पोस्ट" (copy, send on WhatsApp, or put on WhatsApp Status). Every number is real.
 */
export async function LiteHome({ business, profile }: { business: Tables<'businesses'>; profile: Tables<'profiles'> | null }) {
  const now = new Date()
  const [offeringsCount, ready, billing, setup, renewals] = await Promise.all([
    countOfferings(),
    getTodaysReadyPost(now),
    getBillingOverview(),
    getSetupState(),
    getRenewals(),
  ])
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const progress = profileProgress({ business, offeringsCount })
  const aiUsage = billing.usage.find((row) => row.feature_key === 'ai_text_generation')
  const contentLanguage: LanguageCode =
    [business.content_language, profile?.preferred_language].find((code): code is LanguageCode => Boolean(code && isLanguageCode(code))) ?? DEFAULT_LANGUAGE
  const idea = ready ? null : (presentIdeas(ideasForToday(istDateKey(now), exampleGroupFor(business.business_category)), t)[0] ?? null)
  const kind: ReadyPostKind = ready?.kind ?? (idea?.festival ? 'festival' : idea?.type === 'OFFER' ? 'offer' : 'product')
  const KindIcon = KIND_ICONS[kind]
  const today = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(now)

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-sm text-muted-foreground">{today}</p>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {t(greetingKey().replace('greeting.', 'greetingShort.') as MessageKey)}, <span className="text-primary">{business.business_name}</span>
        </h1>
      </header>

      {/* One next step, always on top. */}
      <section aria-labelledby="next-title" className="overflow-hidden rounded-3xl border-2 border-primary/30 bg-card shadow-card">
        <h2 id="next-title" className="bg-brand px-4 py-3 font-display text-lg font-bold text-brand-foreground">
          {t('liteHome.next.title')}
        </h2>
        {!progress.requiredDone && progress.next ? (
          <div className="flex flex-col gap-4 p-4">
            <div className="flex items-start gap-3">
              <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Store className="size-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg leading-snug font-bold">{t('liteHome.profile.title')}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t('liteHome.profile.body', { done: progress.done, total: progress.total })}</p>
                <Progress value={(progress.done / progress.total) * 100} label={t('liteHome.profile.title')} className="mt-2" />
              </div>
            </div>
            <Link href={`/profile/${progress.next}`} className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
              {t('liteHome.profile.start')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4 p-4">
            {progress.complete && (
              <p className="flex items-center gap-2 font-semibold text-success">
                <CheckCircle2 aria-hidden className="size-5" />
                {t('liteHome.profileDone')}
              </p>
            )}
            {!setup?.summary.path ? (
              <>
                <div className="flex items-start gap-3">
                  <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                    <Globe className="size-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg leading-snug font-bold">{t('liteHome.setup.title')}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{t('liteHome.setup.body')}</p>
                  </div>
                </div>
                <Link href="/dashboard/setup" className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
                  {t('liteHome.setup.start')}
                  <ArrowRight aria-hidden className="size-5" />
                </Link>
              </>
            ) : setup.summary.complete || !setup.summary.next ? (
              <Link href="/dashboard/setup" className={cn(buttonVariants({ size: 'xl', variant: 'accent' }), 'w-full rounded-2xl')}>
                <PartyPopper aria-hidden className="size-5" />
                {t('liteHome.setup.allDone')}
              </Link>
            ) : (
              <>
                <SetupCount summary={setup.summary} t={t} />
                <SetupNext next={setup.summary.next} t={t} />
                <Link href="/dashboard/setup" className="inline-flex min-h-11 items-center justify-center gap-1 text-sm font-semibold text-primary hover:underline">
                  {t('liteHome.setup.allSteps')}
                  <ChevronRight aria-hidden className="size-4" />
                </Link>
              </>
            )}
            {/* The setup opens once the required answers are in; the optional ones (photo, about, products, hours) stay one tap away. */}
            {progress.next && (
              <Link
                href={`/profile/${progress.next}`}
                className="inline-flex min-h-11 items-center justify-between gap-2 rounded-2xl border border-border px-3 text-sm font-semibold text-foreground hover:border-primary/40"
              >
                <span className="flex items-center gap-2">
                  <Store aria-hidden className="size-4 text-primary" />
                  {t('liteHome.profile.title')}
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  {t('liteHome.profile.body', { done: progress.done, total: progress.total })}
                  <ChevronRight aria-hidden className="size-4" />
                </span>
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Renewals (Stage E): the website year and the free Starter month. */}
      <RenewalCards renewals={renewals} t={t} locale={locale} />

      {/* आजची पोस्ट: copy or send on WhatsApp; posting to Facebook/Instagram comes after the setup. */}
      <section aria-labelledby="today-title" className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 id="today-title" className="font-display text-lg font-bold">
            {t('liteHome.today.title')}
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-accent gradient-accent px-3 py-1 text-xs font-bold text-accent-ink">
            <KindIcon aria-hidden className="size-3.5" />
            {t(`home.kind.${kind}` as MessageKey)}
          </span>
        </div>
        {ready ? (
          <div className="flex flex-col gap-4 p-4">
            <div className="flex gap-3">
              {ready.pictureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed link from storage
                <img src={ready.pictureUrl} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
              ) : (
                <span aria-hidden className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-muted">
                  <ImageOff className="size-6 text-muted-foreground" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg leading-snug font-bold">{ready.title}</p>
                <p className="mt-1 line-clamp-5 text-sm whitespace-pre-line text-muted-foreground">{ready.shareText}</p>
              </div>
            </div>
            <SharePostActions text={ready.shareText} />
            {/* WhatsApp Status (owner's decision 2026-12-12): the picture as a full-screen status, nothing posted by the app. */}
            {ready.pictureUrl && <StatusShareButton media={{ url: ready.pictureUrl, kind: 'image' }} title={ready.title} text={ready.shareText} />}
            <p className="text-xs text-muted-foreground">{t('liteHome.today.hint')}</p>
          </div>
        ) : idea ? (
          <div className="flex flex-col gap-4 p-4">
            <div>
              <p className="font-display text-lg leading-snug font-bold">{idea.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{idea.brief}</p>
            </div>
            <IdeaActions brief={idea.brief} type={idea.type} language={contentLanguage} aiReady={isAIConfigured()} outOfUses={aiUsage ? aiUsage.remaining <= 0 : false} lite />
          </div>
        ) : null}
        <DailyPostLink t={t} hour={profile?.daily_post_hour} />
      </section>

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
    </div>
  )
}
