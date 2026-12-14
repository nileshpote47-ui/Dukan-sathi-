import { ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/layout/page-header'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { isAdmin } from '@/lib/auth/admin'
import { getProfile, requireOnboardedBusiness, requireUser } from '@/lib/auth/dal'
import { phoneLoginReady } from '@/lib/auth/phone-login'
import { isLanguageCode } from '@/lib/config/languages'
import { getMyPushEndpoints } from '@/lib/data/push'
import { getTranslator } from '@/lib/i18n'
import { formatDate, intlLocale } from '@/lib/utils/datetime'
import { pushPublicKey } from '@/services/push/service'
import { AccountMethods } from './account-methods'
import { DailyPostChoice } from './daily-post-choice'
import { PushReminders } from './push-reminders'
import { WeeklySummaryChoice } from './weekly-summary-choice'
import { SettingsForm } from './settings-form'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const [user, { profile }] = await Promise.all([requireUser(), requireOnboardedBusiness(), getProfile()])
  const t = getTranslator(profile?.preferred_language)
  const [admin, pushEndpoints] = await Promise.all([isAdmin(), getMyPushEndpoints()])
  const pushKey = pushPublicKey()
  const language = profile?.preferred_language && isLanguageCode(profile.preferred_language) ? profile.preferred_language : 'en'

  return (
    <>
      <PageHeader title={t('settings.title')} description={t('settings.subtitle')} />
      <div className="grid max-w-3xl gap-4">
        <Card>
          <CardTitle>{t('settings.account')}</CardTitle>
          <div className="mt-4">
            <AccountMethods email={user.email} phone={user.phone} phoneReady={phoneLoginReady()} />
          </div>
          <dl className="mt-3 grid gap-3 border-t border-border pt-3">
            {profile && (
              <div className="grid gap-0.5 sm:grid-cols-[10rem_1fr]">
                <dt className="text-sm text-muted-foreground">{t('settings.memberSince')}</dt>
                <dd>{formatDate(profile.created_at, intlLocale(language))}</dd>
              </div>
            )}
          </dl>
        </Card>
        {admin && (
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck aria-hidden className="size-5 text-primary" />
              {t('admin.badge')}
            </CardTitle>
            <Link href="/admin" className={buttonVariants({ variant: 'secondary' })}>
              {t('admin.overview.title')}
            </Link>
          </Card>
        )}
        <Card>
          <CardTitle>{t('settings.preferences')}</CardTitle>
          <div className="mt-4">
            <SettingsForm
              language={language}
              productUpdateEmails={profile?.product_update_emails ?? true}
              reminderEmails={profile?.reminder_emails ?? true}
              canEmail={Boolean(user.email)}
            />
          </div>
        </Card>
        {/* Reminder notifications on this phone (competitor features stage 7). The key is the app's PUBLIC push key. */}
        <Card>
          <CardTitle>{t('push.title')}</CardTitle>
          <div className="mt-4">
            {pushKey ? <PushReminders publicKey={pushKey} savedEndpoints={pushEndpoints} /> : <p className="text-muted-foreground">{t('common.comingSoon')}</p>}
          </div>
        </Card>
        {/* The daily post reminder at the owner's chosen time (competitor features stage 9); goes to the phones above. */}
        <Card id="daily-post" className="scroll-mt-20">
          <CardTitle>{t('daily.title')}</CardTitle>
          <div className="mt-4">
            {pushKey ? (
              <DailyPostChoice hour={profile?.daily_post_hour ?? null} hasPhone={pushEndpoints.length > 0} />
            ) : (
              <p className="text-muted-foreground">{t('common.comingSoon')}</p>
            )}
          </div>
        </Card>
        {/* Last week's numbers every Monday morning (competitor features stage 18); goes to the phones above. */}
        <Card id="weekly-summary" className="scroll-mt-20">
          <CardTitle>{t('week.settings.title')}</CardTitle>
          <div className="mt-4">
            {pushKey ? (
              <WeeklySummaryChoice on={profile?.weekly_summary ?? true} hasPhone={pushEndpoints.length > 0} />
            ) : (
              <p className="text-muted-foreground">{t('common.comingSoon')}</p>
            )}
          </div>
        </Card>
      </div>
    </>
  )
}
