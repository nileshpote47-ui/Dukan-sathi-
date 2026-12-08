import { ArrowRight, ChevronDown, FileText, ListChecks } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { DraftCard } from '@/components/create/draft-card'
import { Composer } from '@/components/dashboard/composer'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { exampleGroupFor } from '@/lib/config/category-examples'
import { QUICK_CREATE_BRIEF_MAX, QUICK_CREATE_TYPES, isContentType, type QuickCreateType } from '@/lib/config/content'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { getBillingOverview } from '@/lib/data/billing'
import { getTemplates } from '@/lib/data/content'
import { listDrafts } from '@/lib/data/drafts'
import { getMessages, getTranslator } from '@/lib/i18n'
import { localizeTemplates } from '@/lib/content/template-text'
import { presentIdeas } from '@/lib/ideas/present'
import { ideasForToday } from '@/lib/ideas/today'
import { istDateKey } from '@/lib/utils/datetime'
import { isAIConfigured } from '@/services/ai/provider'
import { CreateFlow } from './create-flow'
import { proOnly } from '@/components/modes/pro-gate'

export const metadata: Metadata = { title: 'Create' }

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const isQuickType = (v: unknown): v is QuickCreateType => (QUICK_CREATE_TYPES as readonly unknown[]).includes(v)

/**
 * Create (dashboard redesign, 2026-12-06): one sentence in the owner's words becomes a post with AI
 * (the composer, moved here from Home), with today's ideas. The step-by-step form stays below for owners
 * who want to fill in every detail; links with ?type= open it directly.
 */
export default async function CreatePage({ searchParams }: PageProps<'/dashboard/create'>) {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const [{ business, profile }, templates, billing, params, drafts] = await Promise.all([
    requireOnboardedBusiness(),
    getTemplates(),
    getBillingOverview(),
    searchParams,
    listDrafts(),
  ])
  const t = getTranslator(profile?.preferred_language)
  const rawType = first(params.type)
  const initialType = isContentType(rawType) ? rawType : null
  const brief = (first(params.brief) ?? '').slice(0, QUICK_CREATE_BRIEF_MAX)
  const as = first(params.as)
  const justMade = first(params.draft)
  const aiReady = isAIConfigured()

  // Content language: business marketing preference → owner's app language → English.
  const language: LanguageCode =
    [business.content_language, profile?.preferred_language].find((code): code is LanguageCode => Boolean(code && isLanguageCode(code))) ??
    DEFAULT_LANGUAGE
  const aiUsage = billing.usage.find((row) => row.feature_key === 'ai_text_generation')
  const ideas = presentIdeas(ideasForToday(istDateKey(new Date()), exampleGroupFor(business.business_category)), t)

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{t('dashboard.ask')}</h1>
        <span aria-hidden className="mt-1.5 block h-1 w-10 rounded-full bg-accent gradient-accent" />
        {aiUsage && (
          <p className="mt-2 text-sm text-muted-foreground">
            {t('dashboard.quota', { remaining: Math.max(aiUsage.remaining, 0), limit: aiUsage.monthly_limit })}
          </p>
        )}
      </header>

      <Composer
        defaultLanguage={language}
        remaining={aiUsage ? aiUsage.remaining : null}
        aiReady={aiReady}
        ideas={ideas}
        initialBrief={brief}
        initialType={isQuickType(as) ? as : 'POST'}
      />

      <section aria-labelledby="drafts-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="drafts-title" className="flex items-center gap-2 font-display text-xl font-bold">
              <FileText aria-hidden className="size-5 text-primary" />
              {t('drafts.title')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('drafts.subtitle')}</p>
          </div>
          {drafts.length > 0 && (
            <Link href="/dashboard/content?status=DRAFT" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              {t('drafts.seeAll')}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}
        </div>
        {drafts.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border bg-card/60 p-5 text-center text-sm text-muted-foreground">{t('drafts.empty')}</p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {drafts.map((draft) => (
              <DraftCard
                key={draft.id}
                draft={draft}
                highlight={draft.id === justMade}
                aiReady={aiReady}
                remaining={aiUsage ? aiUsage.remaining : null}
              />
            ))}
          </div>
        )}
      </section>

      <details open={Boolean(initialType)} className="group rounded-3xl border border-border bg-card shadow-card">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 font-semibold [&::-webkit-details-marker]:hidden">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ListChecks aria-hidden className="size-5" />
          </span>
          <span className="flex-1">
            {t('create.stepByStep')}
            <span className="block text-sm font-normal text-muted-foreground">{t('create.stepByStepHint')}</span>
          </span>
          <ChevronDown aria-hidden className="size-5 transition group-open:rotate-180" />
        </summary>
        <div className="border-t border-border p-4">
          <CreateFlow
            initialType={initialType}
            templates={localizeTemplates(getMessages(profile?.preferred_language), templates)}
            category={business.business_category}
            defaults={{ language, callToAction: business.preferred_cta ?? '', tone: business.tone ?? '' }}
            aiAvailable={aiReady}
          />
        </div>
      </details>
    </div>
  )
}
