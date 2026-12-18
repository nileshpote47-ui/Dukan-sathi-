import { ArrowLeft, ArrowRight, IdCard, ScanQrCode, Sparkles, Tags, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { SectionTabs } from '@/components/ui/section-tabs'
import { READY_TILES, readyGroupOf, readyToolPath, type ReadyTile, type ReadyTool } from '@/lib/config/ready'
import type { MessageKey, Translate } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

const ICONS: Record<ReadyTile, LucideIcon> = { 'rate-card': Tags, stand: ScanQrCode, festivals: Sparkles, 'visiting-card': IdCard }
/** Words of each tile (ready.<key>.title / .desc): the group's name, not only its first tool. */
const KEYS: Record<ReadyTile, string> = { 'rate-card': 'rate', stand: 'stand', festivals: 'festGreet', 'visiting-card': 'card' }

/** The four ready tiles (two across on a phone; an odd last tile spans both). `compact` = the Home card (titles only). */
export function ReadyTiles({ t, compact = false }: { t: Translate; compact?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {READY_TILES.map((tool, index) => {
        const Icon = ICONS[tool]
        const key = KEYS[tool]
        const wide = index === READY_TILES.length - 1 && READY_TILES.length % 2 === 1
        return (
          <li key={tool} className={cn(wide && 'col-span-2')}>
            <Link
              href={readyToolPath(tool)}
              className={cn(
                'flex h-full min-h-24 flex-col gap-2 rounded-2xl border border-border bg-card p-3 transition hover:-translate-y-0.5 hover:border-primary focus-visible:outline-2 focus-visible:outline-ring',
                !compact && 'shadow-card',
              )}
            >
              <span aria-hidden className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="size-5" />
              </span>
              <span className="font-display leading-snug font-bold">{t(`ready.${key}.title` as MessageKey)}</span>
              {!compact && <span className="text-sm text-muted-foreground">{t(`ready.${key}.desc` as MessageKey)}</span>}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** The Home card "दुकानासाठी तयार चित्रं" (Lite and Pro, owner's decision 2026-12-12). */
export function ReadyHomeCard({ t }: { t: Translate }) {
  return (
    <section aria-labelledby="ready-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="ready-title" className="font-display text-lg font-bold">
          {t('ready.title')}
        </h2>
        <Link href="/dashboard/ready" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline">
          {t('ready.all')}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
      <p className="text-sm text-muted-foreground">{t('ready.homeHelp')}</p>
      <ReadyTiles t={t} compact />
    </section>
  )
}

/**
 * Top of every ready page: back to the ready tools, the title, one line of help and, for a tool that is part of a
 * group (feature cleanup stage 3), the tabs of that group.
 */
export function ReadyHeader({
  t,
  title,
  help,
  backHref = '/dashboard/ready',
  backLabel,
  tool,
}: {
  t: Translate
  title: string
  help: string
  backHref?: string
  backLabel?: string
  tool?: ReadyTool
}) {
  const group = tool ? readyGroupOf(tool) : []
  return (
    <header className="flex flex-col gap-2">
      <Link href={backHref} className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
        <ArrowLeft aria-hidden className="size-4" />
        {backLabel ?? t('ready.title')}
      </Link>
      <h1 className="font-display text-2xl leading-tight font-bold">{title}</h1>
      {tool && group.length > 1 && (
        <SectionTabs
          label={t('ready.title')}
          current={readyToolPath(tool)}
          tabs={group.map((item) => ({ href: readyToolPath(item), label: t(`ready.tab.${item}` as MessageKey) }))}
        />
      )}
      <p className="text-muted-foreground">{help}</p>
    </header>
  )
}
