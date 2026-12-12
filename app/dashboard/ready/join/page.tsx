import { ArrowRight, MessageCircle } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { JoinMaker } from '@/components/ready/join-maker'
import { ReadyHeader } from '@/components/ready/ready-tiles'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CUSTOMERS_PATH } from '@/lib/config/customers'
import { getReadyBrand, pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'
import { stepHref } from '@/lib/profile/journey'
import { buildJoinCard } from '@/lib/ready/join'
import { cn } from '@/lib/utils/cn'

export const metadata: Metadata = { title: 'QR to join for offers' }

/**
 * "ऑफरसाठी जोडा" QR (competitor features stage 4; Lite and Pro, owner's choice 2026-12-12): a QR for the counter that
 * opens WhatsApp with "please send me your offers" to the shop's own number. The customer sends it, which is their
 * yes; the owner then adds them to "माझे ग्राहक". Nothing is sent or stored by the app.
 */
export default async function JoinQrPage() {
  const { business, profile } = await requireOnboardedBusiness()
  const t = getTranslator(profile?.preferred_language)
  const language = pictureLanguage(business, profile)
  const card = buildJoinCard(business, getTranslator(language), language)

  if (!card) {
    return (
      <div className="flex flex-col gap-5">
        <ReadyHeader t={t} title={t('ready.join.title')} help={t('ready.join.help')} />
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

  const brand = await getReadyBrand()
  return (
    <div className="flex flex-col gap-5">
      <ReadyHeader t={t} title={t('ready.join.title')} help={t('ready.join.help')} />
      <JoinMaker card={card} brand={brand} printHref="/dashboard/ready/join/print" />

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
    </div>
  )
}
