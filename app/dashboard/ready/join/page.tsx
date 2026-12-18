import { ArrowRight, ExternalLink, MessageCircle, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { JoinMaker } from '@/components/ready/join-maker'
import { JoinNewQrButton } from '@/components/ready/join-new-qr'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMERS_PATH } from '@/lib/config/customers'
import { countQrJoins, getJoinPageUrl } from '@/lib/data/join'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { stepHref } from '@/lib/profile/journey'
import { buildJoinCard } from '@/lib/ready/join'
import { cn } from '@/lib/utils/cn'

export const metadata: Metadata = { title: 'QR to join for offers' }

/**
 * "ऑफरसाठी जोडा" QR (competitor features stage 4; Lite and Pro, owner's choice 2026-12-12). Since stage 33 (owner's
 * request 2026-12-16) the QR opens the shop's join page: the customer types their own number and taps "हो, मला ऑफर
 * पाठवा", and is added to "माझे ग्राहक" by themselves. If the join page's address cannot be made right now, the QR
 * opens WhatsApp as before and the owner adds the customer by hand.
 */
export default async function JoinQrPage() {
  const [{ business, profile }, joinUrl] = await Promise.all([requireOnboardedBusiness(), getJoinPageUrl()])
  const t = getTranslator(profile?.preferred_language)
  const language = pictureLanguage(business, profile)
  const customerT = getTranslator(language)
  const card = buildJoinCard(business, customerT, language, joinUrl)

  if (!card) {
    return (
      <div className="flex flex-col gap-5">
        <ReadyHeader t={t} title={t('ready.join.title')} help={t('ready.join.help')} tool="join" />
        <section aria-labelledby="join-missing" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
          <h2 id="join-missing" className="font-display text-lg font-bold">
            {t('ready.join.noNumber')}
          </h2>
          <p className="text-sm text-muted-foreground">{t('ready.join.noNumberHelp')}</p>
          <Link href={stepHref('contact', 'join')} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
            {t('ready.join.addNumber')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </section>
      </div>
    )
  }

  const [brand, joined] = await Promise.all([getReadyBrand(), card.joinPage ? countQrJoins() : Promise.resolve(0)])
  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.join.title')} help={t('ready.join.help')} tool="join" />
      <JoinMaker card={card} brand={brand} printHref="/dashboard/ready/join/print" />

      {card.joinPage ? (
        <>
          <section aria-labelledby="join-how" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
            <h2 id="join-how" className="font-display text-lg font-bold">
              {t('ready.join.howTitle')}
            </h2>
            <ol className="flex list-decimal flex-col gap-1.5 ps-5 text-sm">
              <li>{t('ready.join.how1')}</li>
              <li>{t('ready.join.how2', { button: customerT('join.page.submit') })}</li>
              <li>{t('ready.join.how3', { source: t('publishing.contacts.source.qr_join') })}</li>
            </ol>
            <p className="flex items-center gap-2 rounded-2xl bg-primary/10 p-3 text-sm font-semibold" data-testid="join-count">
              <Users aria-hidden className="size-5 shrink-0 text-primary" />
              {t('ready.join.count', { count: joined })}
            </p>
            <Link href={CUSTOMERS_PATH} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
              {t('ready.join.toCustomers')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            <a
              href={card.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline"
              data-testid="join-open-page"
            >
              <ExternalLink aria-hidden className="size-4" />
              {t('ready.join.openPage')}
            </a>
            <p className="text-xs text-muted-foreground">{t('ready.join.oldQr')}</p>
          </section>

          <section aria-labelledby="join-new" className="flex flex-col gap-2 rounded-3xl border border-border bg-card p-4">
            <h2 id="join-new" className="font-display text-base font-bold">
              {t('ready.join.newTitle')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('ready.join.newHelp')}</p>
            <JoinNewQrButton />
          </section>
        </>
      ) : (
        <>
          <section aria-labelledby="join-message" className="flex flex-col gap-2 rounded-3xl border border-border bg-card p-4">
            <h2 id="join-message" className="flex items-center gap-2 font-display text-lg font-bold">
              <MessageCircle aria-hidden className="size-5 shrink-0 text-primary" />
              {t('ready.join.messageTitle')}
            </h2>
            <p className="rounded-2xl bg-[#e7fbe0] p-3 text-sm whitespace-pre-line text-[#17201c]">{card.message}</p>
          </section>

          <section aria-labelledby="join-next" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
            <h2 id="join-next" className="font-display text-lg font-bold">
              {t('ready.join.nextTitle')}
            </h2>
            <ol className="flex list-decimal flex-col gap-1.5 ps-5 text-sm">
              <li>{t('ready.join.next1')}</li>
              <li>{t('ready.join.next2', { question: t('publishing.contacts.source'), answer: t('publishing.contacts.source.whatsapp_message') })}</li>
              <li>{t('ready.join.next3', { stop: t('publishing.contacts.optOut') })}</li>
            </ol>
            <Link href={CUSTOMERS_PATH} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
              {t('ready.join.toCustomers')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </section>
        </>
      )}
    </div>
  )
}
