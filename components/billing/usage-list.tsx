import { Progress } from '@/components/ui/progress'
import { SeeAll } from '@/components/ui/see-all'
import { FEATURE_LABELS, LOW_USAGE_SHARE, type FeatureKey } from '@/lib/config/billing'
import { usageLevel } from '@/lib/billing/state'
import type { UsageRow } from '@/lib/data/billing'
import type { MessageKey, Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { isImageGenerationConfigured } from '@/services/media/provider'

const LEVEL_STYLE = {
  available: 'bg-success-soft text-success',
  low: 'bg-muted text-foreground',
  reached: 'bg-destructive-soft text-destructive',
} as const

/**
 * This month's real usage per metered feature (from the ledger). With `visible`, the first rows stay on the
 * screen and the rest fold under "See all" (Billing, Phase 10 Stage F).
 */
export function UsageList({ usage, t, compact, visible }: { usage: UsageRow[]; t: Translate; compact?: boolean; visible?: number }) {
  const picturesReady = isImageGenerationConfigured()
  const rows = usage.filter((row) => row.monthly_limit > 0)
  const item = (row: UsageRow) => {
    const level = usageLevel(row.remaining, row.monthly_limit, LOW_USAGE_SHARE)
    const label =
      t(FEATURE_LABELS[row.feature_key as FeatureKey]) + (row.feature_key === 'image_generation' && !picturesReady ? ` (${t('common.comingSoon')})` : '')
    return (
      <li key={row.feature_key} aria-label={label}>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium">{label}</span>
          <span className="flex items-center gap-2">
            <span className="text-muted-foreground">{t('billing.usedOf', { used: row.used + row.reserved, limit: row.monthly_limit })}</span>
            {!compact && (
              <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', LEVEL_STYLE[level])}>
                {t(`billing.level.${level}` as MessageKey, { n: row.remaining })}
              </span>
            )}
          </span>
        </div>
        <Progress value={row.monthly_limit ? ((row.used + row.reserved) / row.monthly_limit) * 100 : 100} label={label} />
      </li>
    )
  }
  const shown = visible === undefined ? rows : rows.slice(0, visible)
  const rest = visible === undefined ? [] : rows.slice(visible)
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-4">{shown.map(item)}</ul>
      {rest.length > 0 && (
        <SeeAll label={t('common.seeAll')}>
          <ul className="flex flex-col gap-4 pt-2">{rest.map(item)}</ul>
        </SeeAll>
      )}
    </div>
  )
}
