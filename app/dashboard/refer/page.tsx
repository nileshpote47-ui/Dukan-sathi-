import { ArrowLeft, CalendarDays, CheckCircle2, Gift, Sparkles, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ReferralClaimForm } from '@/components/referral/referral-claim-form'
import { ReferralShare } from '@/components/referral/referral-share'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { formatPrice } from '@/lib/billing/format'
import { referralLink } from '@/lib/config/referral'
import { getProduct } from '@/lib/data/billing'
import { getMyReferralCode, getReferralSummary } from '@/lib/data/referral'
import { getTranslator } from '@/lib/i18n'

export const metadata: Metadata = { title: 'Tell a shop' }

/**
 * "मित्र दुकानदाराला सांगा" (competitor features stage 3; Lite and Pro, owner's decisions 2026-12-12). The shop shares
 * its link or code; when a shop it told pays the Automatic setup fee, it gets bonus AI post credits. The amount, the yearly
 * limit and the month rule come from the database (referral_rules), the price from billing_products.
 */
export default async function ReferPage() {
  const [{ profile }, summary, code, product] = await Promise.all([
    requireOnboardedBusiness(),
    getReferralSummary(),
    getMyReferralCode(),
    getProduct('lite-setup'),
  ])
  const t = getTranslator(profile?.preferred_language)
  const price = product ? formatPrice(product.price_paise, product.currency) : null

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href="/dashboard/my-dukaan" className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t('nav.myDukaan')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('refer.title')}</h1>
        <p className="text-muted-foreground">{t('refer.help')}</p>
      </header>

      {!summary || !code ? (
        <p role="status" className="rounded-2xl border border-border bg-card p-4 text-sm">
          {t('refer.unavailable')}
        </p>
      ) : (
        <>
          <section aria-labelledby="refer-rules" className="flex flex-col gap-3 rounded-3xl border border-accent/50 bg-accent-soft p-4">
            <h2 id="refer-rules" className="flex items-center gap-2 font-display text-lg font-bold">
              <Gift aria-hidden className="size-5 shrink-0" />
              {t('refer.rulesTitle')}
            </h2>
            <ul className="flex flex-col gap-2 text-sm">
              <li className="flex items-start gap-2">
                <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0" />
                {price
                  ? t('refer.ruleReward', { credits: summary.bonusCredits, price })
                  : t('refer.ruleRewardNoPrice', { credits: summary.bonusCredits })}
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />
                {t('refer.ruleLimit', { max: summary.maxPerYear })}
              </li>
              <li className="flex items-start gap-2">
                <CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0" />
                {t('refer.ruleMonth', { days: summary.nextMonthInLastDays })}
              </li>
            </ul>
          </section>

          <section aria-labelledby="refer-code" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
            <h2 id="refer-code" className="font-display text-lg font-bold">
              {t('refer.yourCode')}
            </h2>
            <p className="text-center font-mono text-3xl font-bold tracking-[0.3em]">
              {code}
            </p>
            <p className="text-sm text-muted-foreground">{t('refer.codeHelp')}</p>
            <ReferralShare link={referralLink(code)} shareText={t('refer.shareText', { link: referralLink(code) })} />
          </section>

          {/* Feature cleanup stage 4: the numbers show once someone has joined with the owner's link. */}
          {summary.joined > 0 && (
            <section aria-labelledby="refer-counts" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
              <h2 id="refer-counts" className="flex items-center gap-2 font-display text-lg font-bold">
                <Users aria-hidden className="size-5 shrink-0" />
                {t('refer.countsTitle')}
              </h2>
              <dl className="grid grid-cols-2 gap-2">
                <Count label={t('refer.joined')} value={summary.joined} />
                <Count label={t('refer.paid')} value={summary.paid} />
                <Count label={t('refer.thisYear')} value={`${summary.rewardedThisYear} / ${summary.maxPerYear}`} />
                <Count label={t('refer.creditsThisYear')} value={summary.creditsThisYear} />
              </dl>
              {summary.rewardedThisYear >= summary.maxPerYear && <p className="text-sm text-muted-foreground">{t('refer.limitReached')}</p>}
            </section>
          )}

          {summary.referredBySomeone ? (
            <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
              <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              {t('refer.recorded')}
            </p>
          ) : (
            summary.canClaim && (
              <section aria-labelledby="refer-claim" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4">
                <h2 id="refer-claim" className="font-display text-lg font-bold">
                  {t('refer.claim.title')}
                </h2>
                <p className="text-sm text-muted-foreground">{t('refer.claim.help')}</p>
                <ReferralClaimForm />
              </section>
            )
          )}
        </>
      )}
    </div>
  )
}

function Count({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-background p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-display text-2xl font-bold">{value}</dd>
    </div>
  )
}
