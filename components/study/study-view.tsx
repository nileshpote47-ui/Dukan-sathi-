import { ExternalLink, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import type { MessageKey } from '@/lib/i18n'
import type { Translate } from '@/lib/i18n/translate'
import type { MarketStudy } from '@/lib/validation/synqora'

/*
 * Synqora's study, read-only (competitor features stage 19). Shown exactly as Synqora wrote it (cut to STUDY_LIMITS),
 * with Synqora and AI named and a reminder to check before deciding. Links only for https sources, opened without
 * sharing where they came from. The most useful parts (chances, what is missing) are open; the rest is folded.
 */

const LEVEL: Record<string, MessageKey> = {
  low: 'study.level.low',
  medium: 'study.level.medium',
  high: 'study.level.high',
  unknown: 'study.level.unknown',
}

const KIND: Record<MarketStudy['competitors'][number]['kind'], MessageKey> = {
  local_shop: 'study.kind.local_shop',
  online_seller: 'study.kind.online_seller',
  chain_or_brand: 'study.kind.chain_or_brand',
  marketplace: 'study.kind.marketplace',
  informal: 'study.kind.informal',
}

/** A source as a link only when it is a plain https address; anything else stays text. */
export function sourceLink(value: string): string | null {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.toString() : null
  } catch {
    return null
  }
}

function Source({ value }: { value: string }) {
  const href = sourceLink(value)
  if (!href) return <span className="break-words">{value}</span>
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer" className="inline-flex items-center gap-1 font-medium break-all text-primary underline underline-offset-4">
      {new URL(href).hostname}
      <ExternalLink aria-hidden className="size-3.5 shrink-0" />
    </a>
  )
}

function Section({ title, children, open = false, testId }: { title: string; children: ReactNode; open?: boolean; testId: string }) {
  return (
    <details open={open} data-testid={testId} className="group rounded-2xl border border-border bg-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 font-display text-lg font-bold">
        {title}
        <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
          ⌄
        </span>
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">{children}</div>
    </details>
  )
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5">
      {items.map((item, index) => (
        <li key={index} className="break-words">
          {item}
        </li>
      ))}
    </ul>
  )
}

export function StudyView({ t, study, madeOn }: { t: Translate; study: MarketStudy; madeOn: string }) {
  const level = (value: string) => t(LEVEL[value] ?? 'study.level.unknown')
  return (
    <div className="flex flex-col gap-3" data-testid="study-view">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">{t('study.ready.title')}</h2>
        <p className="text-sm text-muted-foreground">{madeOn}</p>
      </div>
      <p role="note" className="flex items-start gap-2 rounded-xl bg-accent-soft p-3 text-sm font-medium" data-testid="study-ai-note">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          {t('study.ready.ai')} {t(study.basis === 'researched' ? 'study.basis.researched' : 'study.basis.estimated')}.
        </span>
      </p>

      {study.localAreaOverview && (
        <Section title={t('study.section.overview')} open testId="study-overview">
          <p className="break-words whitespace-pre-line">{study.localAreaOverview}</p>
        </Section>
      )}

      {study.opportunities.length > 0 && (
        <Section title={t('study.section.opportunities')} open testId="study-opportunities">
          <ul className="flex flex-col gap-2">
            {study.opportunities.map((item, index) => (
              <li key={index} className="flex flex-col gap-1 rounded-xl bg-muted/60 p-3">
                <p className="font-semibold break-words">{item.title}</p>
                <p className="text-sm break-words">{item.description}</p>
                <p className="text-xs text-muted-foreground">
                  {t('study.impact', { level: level(item.expectedImpact) })} · {t('study.effort', { level: level(item.effort) })}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {study.gaps.length > 0 && (
        <Section title={t('study.section.gaps')} open testId="study-gaps">
          <ul className="flex flex-col gap-2">
            {study.gaps.map((item, index) => (
              <li key={index} className="flex flex-col gap-1 rounded-xl bg-muted/60 p-3">
                <p className="font-semibold break-words">{item.gap}</p>
                <p className="text-xs text-muted-foreground">{t('study.impact', { level: level(item.impact) })}</p>
                {item.howToFill && <p className="text-sm break-words">{t('study.howToFill', { text: item.howToFill })}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {study.competitors.length > 0 && (
        <Section title={t('study.section.competitors')} testId="study-competitors">
          <ul className="flex flex-col gap-2">
            {study.competitors.map((item, index) => (
              <li key={index} className="flex flex-col gap-1 rounded-xl bg-muted/60 p-3 text-sm">
                <p className="text-base font-semibold break-words">{item.name}</p>
                <p className="text-muted-foreground">
                  {t(KIND[item.kind])}
                  {item.location ? ` · ${item.location}` : ''}
                </p>
                {item.strengths.length > 0 && (
                  <p className="break-words">
                    <span className="font-semibold">{t('study.strengths')}: </span>
                    {item.strengths.join(', ')}
                  </p>
                )}
                {item.weaknesses.length > 0 && (
                  <p className="break-words">
                    <span className="font-semibold">{t('study.weaknesses')}: </span>
                    {item.weaknesses.join(', ')}
                  </p>
                )}
                {item.source && (
                  <p className="text-xs">
                    <Source value={item.source} />
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(study.demandSignals.length > 0 || study.onlineDemand) && (
        <Section title={t('study.section.demand')} testId="study-demand">
          <ul className="flex flex-col gap-2">
            {study.demandSignals.map((item, index) => (
              <li key={index} className="flex flex-col gap-1 rounded-xl bg-muted/60 p-3 text-sm">
                <p className="font-semibold break-words">
                  {item.signal} · {level(item.level)}
                </p>
                {item.evidence && <p className="break-words">{item.evidence}</p>}
                {item.source && (
                  <p className="text-xs">
                    <Source value={item.source} />
                  </p>
                )}
              </li>
            ))}
          </ul>
          {study.onlineDemand && (
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">{t('study.section.online')}</h3>
              <p className="text-sm break-words">{study.onlineDemand}</p>
            </div>
          )}
        </Section>
      )}

      {study.searchInterest.length > 0 && (
        <Section title={t('study.section.search')} testId="study-search">
          <ul className="flex flex-col gap-1 text-sm">
            {study.searchInterest.map((item, index) => (
              <li key={index} className="break-words">
                <span className="font-semibold" lang={item.language}>
                  {item.keyword}
                </span>{' '}
                · {level(item.interest)}
                {item.note ? ` · ${item.note}` : ''}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {study.customerNeeds.length > 0 && (
        <Section title={t('study.section.needs')} testId="study-needs">
          <Bullets items={study.customerNeeds} />
        </Section>
      )}
      {study.seasonality.length > 0 && (
        <Section title={t('study.section.seasonality')} testId="study-seasons">
          <Bullets items={study.seasonality} />
        </Section>
      )}
      {study.risks.length > 0 && (
        <Section title={t('study.section.risks')} testId="study-risks">
          <Bullets items={study.risks} />
        </Section>
      )}
      {study.sources.length > 0 && (
        <Section title={t('study.section.sources')} testId="study-sources">
          <ul className="flex flex-col gap-1 text-sm">
            {study.sources.map((item, index) => (
              <li key={index}>
                <Source value={item} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}
