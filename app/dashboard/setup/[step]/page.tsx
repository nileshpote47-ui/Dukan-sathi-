import { ArrowLeft, CalendarCheck, CheckCircle2, Download, ExternalLink, Eye, Globe, Info, Link2, PencilLine, Printer, Save } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { OrderCheckoutButton } from '@/components/billing/order-checkout-button'
import { OrderWatcher } from '@/components/billing/order-watcher'
import { ReviewMessage } from '@/components/ready/review-message'
import { AskBox } from '@/components/setup/ask-box'
import { CopyField } from '@/components/setup/copy-field'
import { GOOGLE_LINK_ANCHOR, GoogleHealthCard } from '@/components/setup/google-health-card'
import { LinkForm } from '@/components/setup/link-form'
import { GoogleSubmittedButton, LaterButton } from '@/components/setup/setup-buttons'
import { statusLabel } from '@/components/setup/setup-journey'
import { StepGuide } from '@/components/setup/step-guide'
import { PublishWebsiteButton } from '@/components/setup/website-actions'
import { WebsiteBuilder } from '@/components/setup/website-builder'
import { WebsiteVisitsCard } from '@/components/website/website-visits-card'
import { buttonVariants } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/status-badge'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { allowedChannels, freeSlots } from '@/lib/billing/channels'
import { formatPrice } from '@/lib/billing/format'
import { canRenewWebsite, websiteYear } from '@/lib/billing/products'
import { stepFromSlug, type SetupStep } from '@/lib/config/setup'
import { isWebsiteTemplate, siteAddress } from '@/lib/config/website'
import { getBillingOverview } from '@/lib/data/billing'
import { listSocialAccounts } from '@/lib/data/publishing'
import { getSetupState, type SetupState } from '@/lib/data/setup'
import { getWebsiteVisits } from '@/lib/data/website-visits'
import { pictureLanguage } from '@/lib/data/ready'
import { getModeState } from '@/lib/modes/mode'
import { stepHref } from '@/lib/profile/journey'
import { reviewMessage } from '@/lib/ready/facts'
import { googleProfileHealth } from '@/lib/setup/google-health'
import { getSetupOffer } from '@/lib/data/setup-offer'
import { getTranslator, type MessageKey, type Translate } from '@/lib/i18n'
import { SETUP_STEP_ICONS } from '@/lib/setup/guides'
import { preparedFields, type PreparedFields } from '@/lib/setup/prepared'
import { qrSvg } from '@/lib/setup/qr'
import { hasWhatsAppNumber, type StepState } from '@/lib/setup/status'
import { cn } from '@/lib/utils/cn'
import { formatDate, intlLocale } from '@/lib/utils/datetime'
import { suggestSlugs } from '@/lib/website/slug'
import { ownerSiteUrl } from '@/lib/website/visits'
import { isAIConfigured } from '@/services/ai/provider'
import { getConnector } from '@/services/publishing/registry'
import { isMetaAppLive, isPublishingReady } from '@/services/publishing/env'

export const metadata: Metadata = { title: 'Setup step' }

const CONNECT_ERRORS = ['denied', 'state', 'no_accounts', 'failed', 'not_configured', 'rate_limited', 'plan_channel', 'plan_accounts', 'choose_one'] as const

/** One box on a step page: a heading and what to do. */
function Block({ title, children, className, id }: { title: string; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn('flex scroll-mt-20 flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card', className)}>
      <h2 className="font-display text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

/** The prepared answers to copy (only what the owner saved; empty ones point back to the profile). */
function CopyList({ fields, keys, t }: { fields: PreparedFields; keys: (keyof PreparedFields)[]; t: Translate }) {
  const missing = keys.filter((key) => !fields[key])
  return (
    <Block title={t('setup.copy.title')}>
      <p className="text-sm text-muted-foreground">{t('setup.copy.help')}</p>
      <ul className="flex flex-col gap-2">
        {keys
          .filter((key) => fields[key])
          .map((key) => (
            <CopyField key={key} label={t(`setup.copy.${key}` as MessageKey)} value={fields[key]} />
          ))}
      </ul>
      {missing.length > 0 && (
        <p className="flex items-start gap-2 rounded-2xl bg-accent-soft p-3 text-sm">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            {t('setup.copy.missing', { fields: missing.map((key) => t(`setup.copy.${key}` as MessageKey)).join(', ') })}{' '}
            <Link href="/dashboard/my-dukaan" className="font-semibold text-primary underline underline-offset-4">
              {t('setup.copy.fillIn')}
            </Link>
          </span>
        </p>
      )}
    </Block>
  )
}

function DoneNote({ text }: { text: string }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-2xl bg-success-soft p-3 text-base font-medium text-success">
      <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0" />
      {text}
    </p>
  )
}

/**
 * The website's paid year (Stage E): the date it is paid until, the ₹199 renewal from 30 days before the end, and the
 * closed state after it. The yearly payment is applied by the provider's signed webhook (OrderWatcher waits for it).
 */
async function WebsiteYear({ state, t, locale, paid }: { state: SetupState; t: Translate; locale: string; paid: boolean }) {
  const site = state.website
  const year = websiteYear(site)
  if (!site || year.kind === 'not_started') return null
  const offer = await getSetupOffer()
  const price = offer.yearly ? formatPrice(offer.yearly.price_paise, offer.yearly.currency, locale) : ''
  const renewable = offer.payable && Boolean(offer.yearly) && canRenewWebsite({ path: state.summary.path, site })
  const until = year.paidUntil ? formatDate(year.paidUntil, locale) : ''
  // Closed by the server (not by the date): only our team can reopen it.
  if (site.status === 'CLOSED') return <p className="rounded-2xl bg-destructive-soft p-3 text-base font-medium text-destructive">{t('setup.website.closedNote')}</p>
  return (
    <Block title={t('setup.step.WEBSITE.title')}>
      {paid && (
        <OrderWatcher done={!renewable && year.kind === 'running'} waiting={t('setup.website.renewing')} finished={t('setup.website.renewed', { date: until })} slow={t('billing.order.activationSlow')} />
      )}
      {year.kind === 'closed' ? (
        <p role="alert" className="rounded-2xl bg-destructive-soft p-3 text-base font-medium text-destructive">
          {t('setup.website.expired', { date: until, price })}
        </p>
      ) : (
        <>
          <p className="flex items-start gap-2 text-base font-medium">
            <CalendarCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
            {t('setup.website.paidUntil', { date: until })}
          </p>
          {renewable && (
            <p className="rounded-2xl bg-accent-soft p-3 text-base">
              {year.daysLeft <= 0
                ? t('setup.website.renewToday')
                : year.daysLeft === 1
                  ? t('setup.website.renewTomorrow', { date: until })
                  : t('setup.website.renewDue', { days: year.daysLeft, date: until })}
            </p>
          )}
        </>
      )}
      {/* Hidden while a payment just made is being confirmed, so it is never paid twice. */}
      {renewable && !paid && (
        <OrderCheckoutButton productSlug="website-yearly" returnTo="/dashboard/setup/website" priceLabel={price} label={t('setup.website.renew', { price })} variant={year.kind === 'closed' ? 'accent' : 'primary'} />
      )}
    </Block>
  )
}

async function WebsiteStep({ state, current, t, locale, paid }: { state: SetupState; current: StepState; t: Translate; locale: string; paid: boolean }) {
  const site = state.website
  const automatic = state.summary.path === 'AUTOMATIC'
  const suggestions = suggestSlugs(state.business.business_name, state.business.village)
  const visits = await getWebsiteVisits()
  return (
    <>
      {current.status === 'DONE' && site && (
        <DoneNote text={t('setup.website.live', { address: siteAddress(site.slug) })} />
      )}
      {/* Competitor features stage 16: how many people opened it (the open button is below). */}
      {visits && <WebsiteVisitsCard visits={visits} t={t} locale={locale} links={false} />}
      <WebsiteYear state={state} t={t} locale={locale} paid={paid} />
      <Block title={t('setup.website.stepAddress')}>
        <WebsiteBuilder
          initialSlug={site?.slug ?? suggestions[0] ?? ''}
          savedSlug={site?.slug ?? null}
          initialTemplate={site && isWebsiteTemplate(site.template) ? site.template : 'classic'}
          suggestions={suggestions}
          slugLocked={site?.status === 'PUBLISHED'}
        />
      </Block>
      {site && (
        <Block title={t('setup.website.stepCheck')}>
          <p className="text-base text-muted-foreground">{t(site.approved_at ? 'setup.website.approvedNote' : 'setup.website.checkHelp')}</p>
          <Link href="/dashboard/setup/preview" className={cn(buttonVariants({ size: 'lg', variant: site.approved_at ? 'secondary' : 'primary' }), 'w-full rounded-2xl')}>
            <Eye aria-hidden className="size-5" />
            {t('setup.website.openPreview')}
          </Link>
        </Block>
      )}
      {site?.approved_at && site.status === 'DRAFT' && (
        <Block title={t('setup.website.stepPublish')}>
          {automatic ? (
            <>
              <p className="flex items-start gap-2 text-sm text-muted-foreground">
                <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                {t('setup.website.yearStarts')}
              </p>
              <PublishWebsiteButton />
            </>
          ) : (
            <div className="flex flex-col gap-2 rounded-2xl bg-accent-soft p-3">
              <p className="flex items-start gap-2 text-base">
                <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
                {t('setup.website.manualNote')}
              </p>
              <Link href="/dashboard/setup#automatic" className={cn(buttonVariants({ size: 'lg', variant: 'secondary' }), 'w-full rounded-2xl')}>
                {t('setup.website.goAutomatic')}
              </Link>
            </div>
          )}
        </Block>
      )}
      {site?.status === 'PUBLISHED' && (
        <a href={ownerSiteUrl(site.slug)} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: 'lg', variant: 'secondary' }), 'w-full rounded-2xl')}>
          <Globe aria-hidden className="size-5" />
          {t('setup.website.open')}
          <ExternalLink aria-hidden className="size-4" />
        </a>
      )}
    </>
  )
}

function GoogleStep({ state, current, fields, t, lite }: { state: SetupState; current: StepState; fields: PreparedFields; t: Translate; lite: boolean }) {
  const done = current.status === 'DONE'
  const submitted = Boolean(state.setup?.google_submitted_at)
  const health = googleProfileHealth({ business: state.business, reviewUrl: state.setup?.google_review_url ?? null })
  return (
    <>
      {done && <DoneNote text={t('setup.google.done')} />}
      <CopyList fields={fields} keys={['name', 'category', 'address', 'phone', 'hours', 'description']} t={t} />
      {!done && (
        <Block title={t('setup.google.sentTitle')}>
          <p className="text-base text-muted-foreground">{t(submitted ? 'setup.google.checkingNote' : 'setup.google.sentHelp')}</p>
          <GoogleSubmittedButton submitted={submitted} />
        </Block>
      )}
      <Block title={t('setup.google.linkTitle')} id={GOOGLE_LINK_ANCHOR}>
        <LinkForm kind="google" initial={state.business.google_business_url ?? ''} label={t('setup.google.linkLabel')} hint={t('setup.google.linkHint')} saved="setup.link.saved" />
      </Block>
      {/* After the step's own work (one primary action first): how ready the shop's details are for Google. */}
      <GoogleHealthCard health={health} t={t} lite={lite} here="GOOGLE_PROFILE" />
    </>
  )
}

async function MetaStep({ channel, current, fields, t, notice }: { channel: 'FACEBOOK' | 'INSTAGRAM'; current: StepState; fields: PreparedFields; t: Translate; notice: { connected: number; error: (typeof CONNECT_ERRORS)[number] | undefined } }) {
  const [accounts, billing] = await Promise.all([listSocialAccounts(), getBillingOverview()])
  const plan = billing.currentPlan
  const mine = accounts.filter((a) => a.channel === channel && a.status !== 'DISCONNECTED')
  const connected = mine.filter((a) => a.status === 'CONNECTED')
  const configured = isPublishingReady() && getConnector('meta').isConfigured()
  const allowed = allowedChannels(plan).includes(channel)
  const reconnect = current.status === 'NEEDS_ATTENTION'
  const canConnect = allowed && configured && (reconnect || freeSlots(plan, accounts, channel) > 0)
  const name = channel === 'FACEBOOK' ? 'facebook' : 'instagram'
  return (
    <>
      {notice.connected > 0 && <DoneNote text={t('publishing.accounts.connected', { n: notice.connected })} />}
      {notice.error && (
        <p role="alert" className="rounded-2xl bg-destructive-soft p-3 text-sm font-medium text-destructive">
          {t(`publishing.accounts.error.${notice.error}` as MessageKey)}
        </p>
      )}
      {connected.length > 0 && <DoneNote text={t(`setup.${name}.done` as MessageKey, { name: connected.map((a) => a.external_account_name).filter(Boolean).join(', ') })} />}
      <CopyList fields={fields} keys={channel === 'FACEBOOK' ? ['name', 'category', 'facebookBio', 'phone', 'address', 'hours'] : ['name', 'instagramBio', 'phone']} t={t} />
      {current.status !== 'DONE' && (
        <Block title={t(`setup.${name}.connectTitle` as MessageKey)}>
          <p className="text-base text-muted-foreground">{t(`setup.${name}.connectHelp` as MessageKey)}</p>
          {!isMetaAppLive() && (
            <p className="flex items-start gap-2 rounded-2xl bg-accent-soft p-3 text-sm">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                {t('setup.meta.reviewNote')} {t('setup.meta.notNeeded')}
              </span>
            </p>
          )}
          {canConnect ? (
            <a href={`/api/social/meta/connect?only=${channel}&back=setup`} className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
              <Link2 aria-hidden className="size-5" />
              {t(reconnect ? 'publishing.accounts.reconnect' : (`setup.${name}.connect` as MessageKey))}
            </a>
          ) : (
            <p className="rounded-2xl bg-muted p-3 text-sm text-muted-foreground">
              {t(!configured ? 'publishing.accounts.notSetUp' : !allowed ? 'setup.meta.planNo' : 'publishing.accounts.planLimit', { plan: plan.name, n: plan.max_connected_accounts ?? 0 })}
            </p>
          )}
          <p className="text-xs text-muted-foreground">{t('setup.meta.safety')}</p>
        </Block>
      )}
    </>
  )
}

function ReviewQrStep({ state, current, t, reviewText }: { state: SetupState; current: StepState; t: Translate; reviewText: (link: string) => string }) {
  const link = current.status === 'DONE' ? state.setup?.google_review_url : null
  return (
    <>
      <Block title={t('setup.qr.linkTitle')}>
        <LinkForm kind="review" initial={state.setup?.google_review_url ?? ''} label={t('setup.qr.linkLabel')} hint={t('setup.qr.linkHint')} saved="setup.qr.saved" />
      </Block>
      {link && (
        <Block title={t('setup.qr.readyTitle')}>
          <div className="mx-auto w-full max-w-64 rounded-2xl border border-border bg-white p-2">
            {/* Made on the server from the owner's own saved Google link; contains only squares. */}
            <div role="img" aria-label={t('setup.qr.alt')} className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg(link, 256) }} />
          </div>
          <p className="text-center text-sm text-muted-foreground">{t('setup.qr.readyHelp')}</p>
          <div className="grid grid-cols-2 gap-2">
            <a href="/api/setup/review-qr?format=png" download className={cn(buttonVariants({ size: 'lg' }), 'w-full rounded-2xl px-3 whitespace-nowrap')}>
              <Download aria-hidden className="size-5" />
              {t('setup.qr.download')}
            </a>
            <Link href="/dashboard/setup/qr-print" className={cn(buttonVariants({ size: 'lg', variant: 'secondary' }), 'w-full rounded-2xl px-3 whitespace-nowrap')}>
              <Printer aria-hidden className="size-5" />
              {t('setup.qr.print')}
            </Link>
          </div>
        </Block>
      )}
      {link && (
        /* Competitor features stage 2: the same link as a ready WhatsApp message for customers (stage 23: every customer the same way, Google's rule). */
        <Block title={t('ready.review.stepTitle')}>
          <p className="text-sm text-muted-foreground">{t('ready.review.stepHelp')}</p>
          <ReviewMessage initial={reviewText(link)} />
        </Block>
      )}
    </>
  )
}

/**
 * WhatsApp Business (competitor features stage 26, optional): the details to paste into the app, two ready messages
 * in the shop's post language (customers read them), and the shop's WhatsApp number, saved on the profile's contact
 * question, which comes straight back here. Done = the number is saved; nothing else is claimed.
 */
function WhatsAppStep({ state, current, fields, t, pt }: { state: SetupState; current: StepState; fields: PreparedFields; t: Translate; pt: Translate }) {
  const number = state.business.whatsapp_number?.trim() ?? ''
  const saved = hasWhatsAppNumber(number)
  const shop = state.business.business_name.replace(/\s+/g, ' ').trim()
  return (
    <>
      {current.status === 'DONE' && <DoneNote text={t('setup.whatsapp.done', { number })} />}
      <CopyList fields={fields} keys={['name', 'category', 'address', 'hours', 'description']} t={t} />
      <Block title={t('setup.whatsapp.messagesTitle')}>
        <p className="text-sm text-muted-foreground">{t('setup.whatsapp.messagesHelp')}</p>
        <ul className="flex flex-col gap-2">
          <CopyField label={t('setup.whatsapp.greetingLabel')} value={pt('setup.whatsapp.greeting', { shop })} />
          <CopyField label={t('setup.whatsapp.awayLabel')} value={pt('setup.whatsapp.away')} />
        </ul>
      </Block>
      <Block title={t('setup.whatsapp.numberTitle')} id="whatsapp-number">
        <p className="text-base text-muted-foreground">{t('setup.whatsapp.numberHelp')}</p>
        <Link
          href={stepHref('contact', 'whatsapp')}
          className={cn(buttonVariants({ size: 'lg', variant: saved ? 'secondary' : 'primary' }), 'w-full rounded-2xl')}
        >
          {saved ? <PencilLine aria-hidden className="size-5" /> : <Save aria-hidden className="size-5" />}
          {t(saved ? 'setup.whatsapp.numberChange' : 'setup.whatsapp.numberSave')}
        </Link>
      </Block>
    </>
  )
}

/**
 * One setup step (Phase 10, Stage D; master prompt 7D, 9–11): its meaning and true status, what DukaanSathi prepared
 * or does, the written guide, "मला समजलं नाही, विचारा" and "नंतर करतो". Open in Lite and Pro.
 */
export default async function SetupStepPage({ params, searchParams }: PageProps<'/dashboard/setup/[step]'>) {
  const [{ step: slug }, query] = await Promise.all([params, searchParams])
  const step: SetupStep | null = stepFromSlug(slug)
  if (!step) notFound()
  const [{ business, profile }, state, mode] = await Promise.all([requireOnboardedBusiness(), getSetupState(), getModeState()])
  if (!state) notFound()
  // The path is chosen first (one honest choice screen).
  if (!state.summary.path) redirect('/dashboard/setup')
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const current = state.summary.steps.find((s) => s.step === step)!
  const fields = preparedFields(business, t, locale)
  const Icon = SETUP_STEP_ICONS[step]
  const notice = { connected: Number(query.connected) || 0, error: CONNECT_ERRORS.find((e) => e === query.error) }
  const later = current.status === 'LATER'

  return (
    <div className="flex flex-col gap-4">
      <Link href="/dashboard/setup" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
        <ArrowLeft aria-hidden className="size-4" />
        {t('setup.allSteps')}
      </Link>

      <header className="flex items-start gap-3">
        <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="size-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl leading-snug font-bold">{t(`setup.step.${step}.title` as MessageKey)}</h1>
          <p className="mt-0.5 text-base text-muted-foreground">{t(`setup.step.${step}.body` as MessageKey)}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{t(`setup.step.${step}.why` as MessageKey)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={current.status} label={statusLabel(current, t)} />
            {!current.required && statusLabel(current, t) !== t('setup.optional') && (
              <span className="text-sm text-muted-foreground">{t('setup.optional')}</span>
            )}
          </div>
        </div>
      </header>

      {step === 'WEBSITE' && <WebsiteStep state={state} current={current} t={t} locale={locale} paid={query.paid === 'website-yearly'} />}
      {step === 'GOOGLE_PROFILE' && <GoogleStep state={state} current={current} fields={fields} t={t} lite={mode.mode === 'LITE'} />}
      {(step === 'FACEBOOK' || step === 'INSTAGRAM') && <MetaStep channel={step} current={current} fields={fields} t={t} notice={notice} />}
      {step === 'WHATSAPP' && <WhatsAppStep state={state} current={current} fields={fields} t={t} pt={getTranslator(pictureLanguage(business, profile))} />}
      {step === 'REVIEW_QR' && (
        <ReviewQrStep
          state={state}
          current={current}
          t={t}
          reviewText={(link) => reviewMessage(getTranslator(pictureLanguage(business, profile)), business.business_name, link)}
        />
      )}

      <StepGuide step={step} t={t} locale={locale} />
      <AskBox topic={step} available={isAIConfigured()} />

      {current.status !== 'DONE' && (
        <div className="flex justify-center">
          <LaterButton step={step} later={later} />
        </div>
      )}
    </div>
  )
}
