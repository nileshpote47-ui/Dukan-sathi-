import { ArrowLeft, ArrowRight, PlusCircle } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { DraftCard } from '@/components/create/draft-card'
import { PageHeader } from '@/components/layout/page-header'
import { proOnly } from '@/components/modes/pro-gate'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { getBillingOverview } from '@/lib/data/billing'
import { listDrafts } from '@/lib/data/drafts'
import { getTranslator } from '@/lib/i18n'
import { isAIConfigured } from '@/services/ai/provider'

export const metadata: Metadata = { title: 'Drafts' }

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/**
 * Create › drafts (Phase 10, Stage F): the owner's newest drafts on their own screen, so Create keeps one
 * job (write one line, tap Make it). A post just made opens here at the top, with its chat ready for changes.
 */
export default async function DraftsPage({ searchParams }: PageProps<'/dashboard/create/drafts'>) {
  // Lite owners see a short "this is in Pro" screen with their next step (Phase 10, Stage C).
  const gate = await proOnly()
  if (gate) return gate
  const [{ profile }, billing, params, drafts] = await Promise.all([requireOnboardedBusiness(), getBillingOverview(), searchParams, listDrafts()])
  const t = getTranslator(profile?.preferred_language)
  const justMade = first(params.draft)
  const aiReady = isAIConfigured()
  const aiUsage = billing.usage.find((row) => row.feature_key === 'ai_text_generation')

  return (
    <div className="flex flex-col gap-4">
      <Link href="/dashboard/create" className="-mb-2 inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline">
        <ArrowLeft aria-hidden className="size-4" />
        {t('nav.create')}
      </Link>
      <PageHeader title={t('drafts.title')} description={t('drafts.subtitle')} />
      {aiUsage && (
        <p className="-mt-4 text-sm text-muted-foreground">
          {t('dashboard.quota', { remaining: Math.max(aiUsage.remaining, 0), limit: aiUsage.monthly_limit })}
        </p>
      )}

      <section aria-label={t('drafts.title')} className="flex flex-col gap-3">
        {drafts.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border bg-card/60 p-6 text-center">
            <p className="text-muted-foreground">{t('drafts.empty')}</p>
            <Link href="/dashboard/create" className={buttonVariants()}>
              <PlusCircle aria-hidden className="size-4" />
              {t('nav.create')}
            </Link>
          </div>
        ) : (
          <>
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
            <Link
              href="/dashboard/content?status=DRAFT"
              className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t('drafts.seeAll')}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </>
        )}
      </section>
    </div>
  )
}
