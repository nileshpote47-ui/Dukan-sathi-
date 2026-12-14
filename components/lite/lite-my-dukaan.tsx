import 'server-only'
import { ArrowRight, CalendarRange, ChevronRight, Gift, MapPin, MessageSquareReply, Settings, Sparkles, Telescope, Users } from 'lucide-react'
import Link from 'next/link'
import { LogoutButton } from '@/components/layout/dashboard-nav'
import { ProfileSummary } from '@/components/profile/profile-summary'
import { buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { WebsiteVisitsCard } from '@/components/website/website-visits-card'
import { NEARBY_PATH } from '@/lib/config/nearby'
import { REVIEW_REPLY_PATH } from '@/lib/config/review-reply'
import { STUDY_PATH } from '@/lib/config/synqora'
import { WEEK_SUMMARY_PATH } from '@/lib/config/weekly-summary'
import { getAssetUrls } from '@/lib/data/media'
import { listOfferingsWithPhotos } from '@/lib/data/offerings'
import { getWebsiteVisits } from '@/lib/data/website-visits'
import { getTranslator } from '@/lib/i18n'
import { stepHref } from '@/lib/profile/journey'
import { profileProgress } from '@/lib/profile/progress'
import { cn } from '@/lib/utils/cn'
import { intlLocale } from '@/lib/utils/datetime'
import type { Tables } from '@/types/database'

/**
 * Lite "माझं दुकान" (Phase 10, Stage C): the shop as customers will see it, with "बदला" on every part (each opens
 * one question and comes back here), the next unanswered question if any, settings and logout. Brand colours,
 * accounts and billing stay in Pro.
 */
export async function LiteMyDukaan({ business, profile }: { business: Tables<'businesses'>; profile: Tables<'profiles'> | null }) {
  const [offerings, urls, visits] = await Promise.all([
    listOfferingsWithPhotos(),
    business.logo_asset_id ? getAssetUrls([business.logo_asset_id]) : Promise.resolve<Record<string, string>>({}),
    getWebsiteVisits(),
  ])
  const t = getTranslator(profile?.preferred_language)
  const progress = profileProgress({ business, offeringsCount: offerings.length })

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold">{t('nav.lite.shop')}</h1>
        <p className="text-base text-muted-foreground">{t('liteShop.subtitle')}</p>
      </div>

      {progress.next && (
        <section className="flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-4">
          <div>
            <h2 className="font-semibold">{t('liteHome.profile.title')}</h2>
            <p className="mt-1 text-sm">{t('liteHome.profile.body', { done: progress.done, total: progress.total })}</p>
            <Progress value={(progress.done / progress.total) * 100} label={t('liteHome.profile.title')} className="mt-2 bg-card" />
          </div>
          <Link href={stepHref(progress.next)} className={cn(buttonVariants({ size: 'lg' }), 'w-full rounded-2xl')}>
            {t('liteHome.profile.start')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </section>
      )}

      {/* Competitor features stage 16: how many people opened the shop's website (owner only). */}
      {visits && <WebsiteVisitsCard visits={visits} t={t} locale={intlLocale(profile?.preferred_language)} />}

      <ProfileSummary
        business={business}
        language={profile?.preferred_language ?? null}
        logoUrl={business.logo_asset_id ? (urls[business.logo_asset_id] ?? null) : null}
        offerings={offerings}
        returnTo="shop"
        t={t}
        intl={intlLocale(profile?.preferred_language)}
      />

      <nav aria-label={t('nav.settings')} className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-2">
        {/* Competitor features stage 2: the ready pictures (also on Home). */}
        <Link
          href="/dashboard/ready"
          className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Sparkles aria-hidden className="size-5 text-primary" />
          <span className="flex-1">{t('nav.ready')}</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        {/* Competitor features stage 3: the customer list and WhatsApp offers; telling other shops (reward). */}
        <Link
          href="/dashboard/customers"
          className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Users aria-hidden className="size-5 text-primary" />
          <span className="flex-1">{t('nav.customers')}</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        {/* Competitor features stage 18: last week's numbers (also sent every Monday as a phone notification). */}
        <Link
          href={WEEK_SUMMARY_PATH}
          className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <CalendarRange aria-hidden className="size-5 text-primary" />
          <span className="flex-1">{t('nav.week')}</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        {/* Competitor features stage 8: the shop's Google stars and reviews next to nearby shops, once a month. */}
        <Link
          href={NEARBY_PATH}
          className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <MapPin aria-hidden className="size-5 text-primary" />
          <span className="flex-1">{t('nav.nearby')}</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        {/* Competitor features stage 19: Synqora's study of the shop's local market ("लवकरच" until Synqora is live). */}
        <Link
          href={STUDY_PATH}
          className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Telescope aria-hidden className="size-5 text-primary" />
          <span className="flex-1">{t('nav.study')}</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        {/* Competitor features stage 10: a polite reply to a Google review, written by AI (one credit). */}
        <Link
          href={REVIEW_REPLY_PATH}
          className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <MessageSquareReply aria-hidden className="size-5 text-primary" />
          <span className="flex-1">{t('nav.reviewReply')}</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <Link
          href="/dashboard/refer"
          className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Gift aria-hidden className="size-5 text-primary" />
          <span className="flex-1">{t('nav.refer')}</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <Link
          href="/dashboard/settings"
          className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Settings aria-hidden className="size-5 text-primary" />
          <span className="flex-1">{t('nav.settings')}</span>
          <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
        </Link>
        <LogoutButton className="min-h-12" />
      </nav>
    </div>
  )
}
