import { ExternalLink, Eye, MessageCircle } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { siteUrlFor } from '@/lib/config/website'
import type { WebsiteVisits } from '@/lib/data/website-visits'
import type { MessageKey, Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { formatDayKey } from '@/lib/utils/datetime'
import { ownerSiteUrl } from '@/lib/website/visits'

/**
 * "तुमची वेबसाइट किती लोकांनी पाहिली" (competitor features stage 16): today, the last 7 days and this month, from the
 * shop's own counted visits (one phone once a day; the owner's phone not counted). Lite and Pro My Dukaan and the
 * website step. Real numbers only: zero is shown as zero with a hint to share the address.
 */
export function WebsiteVisitsCard({
  visits,
  t,
  locale,
  links = true,
  className,
}: {
  visits: WebsiteVisits
  t: Translate
  locale: string
  /** Open / share buttons (off on the website step, which has its own). */
  links?: boolean
  className?: string
}) {
  const num = (n: number) => new Intl.NumberFormat(locale).format(n)
  const tiles: { key: string; label: MessageKey; value: number }[] = [
    { key: 'today', label: 'visits.today', value: visits.today },
    { key: 'week', label: 'visits.week', value: visits.week },
    { key: 'month', label: 'visits.month', value: visits.month },
  ]
  const share = `https://wa.me/?text=${encodeURIComponent(t('visits.shareText', { url: siteUrlFor(visits.slug) }))}`

  return (
    <section aria-labelledby="website-visits-title" data-testid="website-visits" className={cn('flex flex-col gap-3 rounded-2xl border border-border bg-card p-4', className)}>
      <h2 id="website-visits-title" className="flex items-center gap-2 font-semibold">
        <Eye aria-hidden className="size-5 shrink-0 text-primary" />
        {t('visits.title')}
      </h2>
      {!visits.open && <p className="rounded-xl bg-accent-soft p-3 text-sm">{t('visits.closed')}</p>}
      <dl className="grid grid-cols-3 gap-2">
        {tiles.map((tile) => (
          <div key={tile.key} data-testid={`visits-${tile.key}`} className="flex flex-col items-center gap-0.5 rounded-xl bg-muted/60 px-1 py-3 text-center">
            <dt className="text-xs leading-tight text-muted-foreground">{t(tile.label)}</dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{num(tile.value)}</dd>
          </div>
        ))}
      </dl>
      {visits.open && visits.month === 0 && visits.week === 0 && <p className="text-sm">{t('visits.none')}</p>}
      <p className="text-xs text-muted-foreground">
        {t('visits.how')}
        {visits.since && <> {t('visits.since', { date: formatDayKey(visits.since, locale) })}</>}
      </p>
      {links && visits.open && (
        <div className="grid grid-cols-2 gap-2">
          <a href={ownerSiteUrl(visits.slug)} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: 'secondary' }), 'rounded-xl')}>
            {t('setup.website.open')}
            <ExternalLink aria-hidden className="size-4" />
          </a>
          <a href={share} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: 'secondary' }), 'rounded-xl')}>
            <MessageCircle aria-hidden className="size-4" />
            {t('visits.share')}
          </a>
        </div>
      )}
    </section>
  )
}
