'use client'

import { Users } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useId, useState } from 'react'
import { CustomerSendList, type OfferCustomer } from '@/components/customers/send-list'
import { ReadyCanvas } from '@/components/ready/ready-canvas'
import { ShareImageActions, SizeChips } from '@/components/ready/share-image-actions'
import { buttonVariants } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Textarea } from '@/components/ui/input'
import { CUSTOMERS_PATH, FESTIVAL_OFFER_LINE_MAX } from '@/lib/config/customers'
import { READY_PICTURE_SIZES, type ReadyPictureSize } from '@/lib/config/ready'
import { cleanOfferLine, festivalOfferMessage } from '@/lib/customers/festival-offer'
import { offerText } from '@/lib/customers/offer'
import type { ReadyBrand } from '@/lib/data/ready'
import { parseStored, useStored, writeStored } from '@/lib/drafts/store'
import { useI18n } from '@/lib/i18n/provider'
import type { MeasureText } from '@/lib/media/poster-layout'
import { readyFileName } from '@/lib/ready/facts'
import { layoutGreeting } from '@/lib/ready/layouts'
import { cn } from '@/lib/utils/cn'

export interface FestivalChoice {
  /** The festival's slug, or (competitor features stage 32) the local event's id. */
  slug: string
  /** Chip and heading name in the owner's app language ("दिवाळी"), or the owner's own name of a local event. */
  label: string
  /** "आज" or "5 दिवस बाकी", in the owner's app language. */
  when: string
  /**
   * The festival wish in the shop's post language (owner-approved greet.festival.<slug>), or for a local event the
   * approved jatra.wish frame around the owner's own name of it.
   */
  wish: string
}

const FESTIVAL_DRAFT_PREFIX = 'ds-fest-offer-'
const SENT_KEY = 'ds-fest-offer-sent'

/**
 * "सणाची ऑफर" (competitor features stage 5): the owner writes the offer once; it goes on the festival wish picture
 * (post and full-screen status sizes, shared through the phone's menu) and into the message customers get, sent one
 * customer at a time from the owner's own WhatsApp with the stop line always added. Without an offer the picture
 * shows the plain festival wish and nothing can be sent. No AI, no credit; nothing is stored on the server.
 * Competitor features stage 32: the same page makes the offer for the shop's own local fairs and festivals (जत्रा,
 * उत्सव), with its own phone keys (`ds-jatra-offer-…`), picture file name and "which one?" label.
 */
export function FestivalOfferMaker({
  festivals,
  initial,
  customers,
  shopName,
  footerLine,
  brand,
  wishLine,
  optOutLine,
  pickLabel,
  draftPrefix = FESTIVAL_DRAFT_PREFIX,
  sentKey = SENT_KEY,
  fileKind = 'festival-offer',
}: {
  festivals: FestivalChoice[]
  initial: string
  customers: OfferCustomer[]
  shopName: string
  footerLine: string
  brand: ReadyBrand
  /** The usual festival line (greet.festival.line), shown on the picture until the owner writes an offer. */
  wishLine: string
  optOutLine: string
  /** The chips' "which one?" label; the festival page's by default. */
  pickLabel?: string
  /** Where the typed offer is kept on the phone, per choice (removed on Log out, LOG_OUT_PREFIXES). */
  draftPrefix?: string
  /** Where the "पाठवलं" ticks are kept on the phone (removed on Log out). */
  sentKey?: string
  fileKind?: 'festival-offer' | 'jatra-offer'
}) {
  const { t } = useI18n()
  const id = useId()
  const [slug, setSlug] = useState<string>(initial)
  const festival = festivals.find((f) => f.slug === slug) ?? festivals[0]
  const draftKey = `${draftPrefix}${festival.slug}`
  const draftRaw = useStored(draftKey)
  // Typed this visit, per festival; null until the owner types (the saved draft, if any, is shown until then).
  const [typed, setTyped] = useState<Partial<Record<string, string>>>({})
  const offer = typed[festival.slug] ?? parseStored<string>(draftRaw) ?? ''
  const setOffer = (value: string) => {
    setTyped((all) => ({ ...all, [festival.slug]: value }))
    writeStored(draftKey, value)
  }
  const [size, setSize] = useState<ReadyPictureSize>('post')
  const [file, setFile] = useState<File | null>(null)
  const { width, height } = READY_PICTURE_SIZES[size]

  const line = cleanOfferLine(offer) || wishLine
  const message = offerText(festivalOfferMessage({ wish: festival.wish, offer, shop: shopName }), optOutLine)

  const build = useCallback(
    (measure: MeasureText, hasLogo: boolean) =>
      layoutGreeting({ width, height, title: festival.wish, line, morning: false, shopName, footerLine, colors: brand.colors, hasLogo, measure }),
    [width, height, festival.wish, line, shopName, footerLine, brand.colors],
  )

  return (
    <div className="flex flex-col gap-5">
      {festivals.length > 1 && (
        <div role="group" aria-label={pickLabel ?? t('festOffer.pick')} className="flex flex-wrap gap-2">
          {festivals.map((f) => (
            <Chip key={f.slug} selected={f.slug === festival.slug} onClick={() => setSlug(f.slug)}>
              {t('festOffer.chip', { festival: f.label, when: f.when })}
            </Chip>
          ))}
        </div>
      )}

      <section aria-labelledby={`${id}-offer`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id={`${id}-offer`} className="font-display text-lg font-bold">
          {t('festOffer.step1')}
        </h2>
        <label htmlFor={`${id}-line`} className="text-sm font-semibold">
          {t('festOffer.offerLabel', { festival: festival.label })}
        </label>
        <Textarea
          id={`${id}-line`}
          value={offer}
          onChange={(e) => setOffer(e.target.value)}
          rows={2}
          maxLength={FESTIVAL_OFFER_LINE_MAX}
          placeholder={t('festOffer.placeholder')}
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {t('festOffer.offerHint')}
        </p>
      </section>

      <section aria-labelledby={`${id}-picture`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id={`${id}-picture`} className="font-display text-lg font-bold">
          {t('festOffer.step2')}
        </h2>
        <p className="text-sm text-muted-foreground">{cleanOfferLine(offer) ? t('festOffer.pictureHelp') : t('festOffer.pictureNoOffer')}</p>
        <ReadyCanvas
          width={width}
          height={height}
          build={build}
          logoUrl={brand.logoUrl}
          fileName={readyFileName(shopName, fileKind, 'jpg')}
          label={`${festival.wish} ${line}`}
          onFile={setFile}
          className="mx-auto max-w-sm"
        />
        <SizeChips value={size} onChange={setSize} />
        <ShareImageActions file={file} />
        <p className="text-xs text-muted-foreground">{t('festOffer.statusHint')}</p>
      </section>

      <section aria-labelledby={`${id}-send`} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        {customers.length === 0 ? (
          <>
            <h2 id={`${id}-send`} className="font-display text-lg font-bold">
              {t('festOffer.step3')}
            </h2>
            <div className="flex items-start gap-3">
              <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Users className="size-5" />
              </span>
              <p className="text-sm text-muted-foreground">{t('festOffer.noCustomers')}</p>
            </div>
            <Link href={CUSTOMERS_PATH} className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
              {t('customers.add')}
            </Link>
          </>
        ) : (
          <>
            <CustomerSendList
              heading={
                <h2 id={`${id}-send`} className="font-display text-lg font-bold">
                  {t('festOffer.step3')}
                </h2>
              }
              intro={
                message ? (
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-semibold">{t('customers.send.preview')}</p>
                    <p className="rounded-2xl bg-[#e7fbe0] p-3 text-sm whitespace-pre-line text-[#17201c]">{message}</p>
                  </div>
                ) : null
              }
              customers={customers}
              text={message}
              sentKey={sentKey}
              emptyHint={t('festOffer.writeFirst')}
            />
          </>
        )}
      </section>
    </div>
  )
}
