'use client'

import { CheckCircle2, ExternalLink, Info, MapPin, MessageCircle, QrCode, Search, Star } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { chooseMyShopAction, compareNearbyAction, findMyShopAction } from '@/app/dashboard/nearby/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { readyToolPath } from '@/lib/config/ready'
import { setupStepPath } from '@/lib/config/setup'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import type { Comparison, ComparisonRow } from '@/lib/nearby/compare'
import { cn } from '@/lib/utils/cn'
import { formatLongDate, intlLocale } from '@/lib/utils/datetime'
import type { PlaceCandidate } from '@/services/places/types'

/*
 * Comparing the shop with nearby shops on Google (competitor features stage 8; owner's decisions 2026-12-13).
 * Google's answers live only in this screen's memory: nothing is stored, and the list is gone when the page closes.
 */

/**
 * Google's attribution for Places content shown without a Google map: the words "Google Maps", never translated,
 * on one line, Roboto (or the phone's sans-serif), 12–16 px, #5E5E5E on light and white on dark, next to the content.
 */
function GoogleMapsAttribution({ className }: { className?: string }) {
  return (
    <span
      translate="no"
      className={cn('notranslate font-[Roboto,Arial,sans-serif] text-sm whitespace-nowrap text-[#5E5E5E] dark:text-white', className)}
    >
      Google Maps
    </span>
  )
}

const GOOGLE_STEP = setupStepPath('GOOGLE_PROFILE')

/** "Google वर तुमचं दुकान शोधा": the owner searches with the shop's own name and town and picks their shop. */
export function FindShop({ words }: { words: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [candidates, setCandidates] = useState<PlaceCandidate[] | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [searching, startSearch] = useTransition()
  const [choosing, setChoosing] = useState<string | null>(null)
  const [, startChoose] = useTransition()

  const search = () => {
    setError(null)
    setNotFound(false)
    startSearch(async () => {
      const result = await findMyShopAction()
      if (!result.ok) {
        setError(result.error)
        return
      }
      const found = result.data?.candidates ?? []
      setCandidates(found)
      setNotFound(found.length === 0)
    })
  }

  const choose = (placeId: string) => {
    setError(null)
    setChoosing(placeId)
    startChoose(async () => {
      const result = await chooseMyShopAction({ placeId })
      setChoosing(null)
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success(t(result.message ?? 'nearby.find.saved'))
      router.refresh()
    })
  }

  return (
    <section aria-labelledby="nearby-find" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
      <h2 id="nearby-find" className="font-display text-lg font-bold">
        {t('nearby.find.title')}
      </h2>
      <p className="text-sm text-muted-foreground">{t('nearby.find.body', { words })}</p>
      <Button variant="accent" size="xl" fullWidth onClick={search} loading={searching} className="rounded-2xl">
        {!searching && <Search aria-hidden className="size-5" />}
        {searching ? t('nearby.find.searching') : t('nearby.find.button')}
      </Button>
      <ActionError messageKey={error} />

      {candidates && candidates.length > 0 && !notFound && (
        <div className="flex flex-col gap-2" data-testid="nearby-candidates">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-semibold">{t('nearby.find.pick')}</h3>
            <GoogleMapsAttribution />
          </div>
          <ul className="flex flex-col gap-2">
            {candidates.map((place) => (
              <li key={place.id} className="flex flex-col gap-2 rounded-2xl border border-border p-3">
                <p className="flex items-start gap-2">
                  <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold break-words">{place.name}</span>
                    {place.address && <span className="text-sm break-words text-muted-foreground">{place.address}</span>}
                  </span>
                </p>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => choose(place.id)}
                  loading={choosing === place.id}
                  disabled={choosing !== null}
                >
                  <CheckCircle2 aria-hidden className="size-4" />
                  {t('nearby.find.choose')}
                </Button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" fullWidth onClick={() => setNotFound(true)} disabled={choosing !== null}>
            {t('nearby.find.notMine')}
          </Button>
        </div>
      )}

      {notFound && (
        <div role="status" className="flex flex-col gap-2 rounded-2xl bg-accent-soft p-3 text-sm">
          <p className="flex items-start gap-2">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t('nearby.find.none')}
          </p>
          <Link href={GOOGLE_STEP} className="inline-flex min-h-11 items-center self-start font-semibold text-primary underline underline-offset-4">
            {t('nearby.find.noneLink')}
          </Link>
        </div>
      )}
    </section>
  )
}

type NearbyResult = Comparison & { noKind: boolean }

/**
 * "या महिन्याची तुलना": once per India-time month. The owner is told before the tap that the list shows only now;
 * after the tap it stays on this screen until the page is closed.
 */
export function ComparePanel({ comparedAt, nextAt }: { comparedAt: string | null; nextAt: string }) {
  const { t, locale } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [result, setResult] = useState<NearbyResult | null>(null)
  const [doneUntil, setDoneUntil] = useState<string | null>(comparedAt ? nextAt : null)
  const [error, setError] = useState<MessageKey | null>(null)
  const [working, startCompare] = useTransition()
  const [changing, startChange] = useTransition()

  const compare = () => {
    setError(null)
    startCompare(async () => {
      const outcome = await compareNearbyAction()
      if (outcome.ok && outcome.data) {
        setResult(outcome.data)
        return
      }
      if (!outcome.ok && outcome.error === 'nearby.compare.monthDone') {
        setDoneUntil(outcome.nextAt ?? nextAt)
        return
      }
      if (!outcome.ok && (outcome.error === 'nearby.compare.shopGone' || outcome.error === 'nearby.compare.noShop')) {
        // The saved place is gone: the page goes back to "find your shop".
        toast.error(t(outcome.error))
        router.refresh()
        return
      }
      setError(outcome.ok ? 'nearby.error.google' : outcome.error)
    })
  }

  const changeShop = () => {
    setError(null)
    startChange(async () => {
      const outcome = await chooseMyShopAction({ placeId: null })
      if (!outcome.ok) {
        setError(outcome.error)
        return
      }
      toast.success(t(outcome.message ?? 'nearby.find.forgotten'))
      router.refresh()
    })
  }

  if (result) return <ComparisonList result={result} />

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
        <p className="flex items-start gap-2 font-medium">
          <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
          {t('nearby.find.chosen')}
        </p>
        <Button variant="link" onClick={changeShop} loading={changing} disabled={working} className="min-h-11 self-start">
          {t('nearby.find.change')}
        </Button>
      </section>

      <section aria-labelledby="nearby-compare" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="nearby-compare" className="font-display text-lg font-bold">
          {t('nearby.compare.title')}
        </h2>
        {doneUntil ? (
          <p role="status" className="rounded-2xl bg-muted p-3 text-sm font-medium">
            {t('nearby.compare.monthDone', { date: formatLongDate(doneUntil, intlLocale(locale)) })}
          </p>
        ) : (
          <>
            <p className="flex items-start gap-2 rounded-2xl border border-accent/50 bg-accent-soft p-3 text-sm">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              {t('nearby.compare.once')}
            </p>
            <Button variant="accent" size="xl" fullWidth onClick={compare} loading={working} disabled={changing} className="rounded-2xl">
              {!working && <Star aria-hidden className="size-5" />}
              {working ? t('nearby.compare.working') : t('nearby.compare.button')}
            </Button>
          </>
        )}
        <ActionError messageKey={error} />
      </section>
    </div>
  )
}

function ComparisonList({ result }: { result: NearbyResult }) {
  const { t } = useI18n()
  const km = result.radiusMeters / 1000
  return (
    <div className="flex flex-col gap-4">
      {/* Without a kind to compare with, this month's comparison was given back: the "once" note would be wrong. */}
      {!result.noKind && (
        <p className="flex items-start gap-2 rounded-2xl border border-accent/50 bg-accent-soft p-3 text-sm">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t('nearby.compare.once')}
        </p>
      )}

      <section aria-labelledby="nearby-list" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card" data-testid="nearby-list">
        <h2 id="nearby-list" className="font-display text-lg font-bold">
          {t('nearby.compare.title')}
        </h2>
        {result.noKind ? (
          <p className="rounded-2xl bg-muted p-3 text-sm">{t('nearby.compare.noKind')}</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {result.others > 0 ? t('nearby.compare.within', { n: result.others, km }) : t('nearby.compare.none', { km })}
          </p>
        )}
        <ol className="flex flex-col gap-2">
          {result.rows.map((row, index) => (
            <ComparisonItem key={row.id} row={row} position={index + 1} />
          ))}
        </ol>
        <div className="flex flex-col gap-1 border-t border-border pt-3">
          <GoogleMapsAttribution />
          <p className="text-xs text-muted-foreground">{t('nearby.compare.source')}</p>
        </div>
      </section>

      <section aria-labelledby="nearby-tips" className="flex flex-col gap-2 rounded-3xl border border-border bg-card p-4">
        <h2 id="nearby-tips" className="font-display text-lg font-bold">
          {t('nearby.compare.tipsTitle')}
        </h2>
        <Link href={setupStepPath('REVIEW_QR')} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted">
          <QrCode aria-hidden className="size-5 shrink-0 text-primary" />
          {t('nearby.compare.tipQr')}
        </Link>
        <Link href={readyToolPath('review')} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-muted">
          <MessageCircle aria-hidden className="size-5 shrink-0 text-primary" />
          {t('nearby.compare.tipMessage')}
        </Link>
      </section>
    </div>
  )
}

function ComparisonItem({ row, position }: { row: ComparisonRow; position: number }) {
  const { t } = useI18n()
  const name = (
    <span className="font-semibold break-words">
      {row.name}
      {row.mapsUrl && <ExternalLink aria-hidden className="ml-1 inline size-3.5 align-baseline text-muted-foreground" />}
    </span>
  )
  return (
    <li
      className={cn('flex items-start gap-3 rounded-2xl border p-3', row.own ? 'border-primary bg-primary-soft' : 'border-border')}
      data-own={row.own || undefined}
    >
      <span aria-hidden className="mt-0.5 w-6 shrink-0 text-center font-display font-bold text-muted-foreground tabular-nums">
        {position}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {row.own && (
          <span className="self-start rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{t('nearby.compare.yours')}</span>
        )}
        {row.mapsUrl ? (
          <a
            href={row.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('nearby.compare.open', { name: row.name })}
            className="inline-flex min-h-11 items-center text-foreground hover:underline"
          >
            {name}
          </a>
        ) : (
          name
        )}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {row.rating !== null ? (
            <span className="inline-flex items-center gap-1 font-semibold">
              <Star aria-hidden className="size-4 fill-accent text-accent" />
              {t('nearby.compare.stars', { rating: row.rating.toFixed(1) })}
            </span>
          ) : (
            <span className="text-muted-foreground">{t('nearby.compare.noStars')}</span>
          )}
          <span className="text-muted-foreground">{t('nearby.compare.reviews', { n: row.reviews })}</span>
        </p>
      </div>
    </li>
  )
}
