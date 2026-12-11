import { ArrowLeft, Eye, PencilLine } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ShopSite } from '@/components/site/shop-site'
import { ApproveWebsiteButton } from '@/components/setup/website-actions'
import { buttonVariants } from '@/components/ui/button'
import { BottomActionBar } from '@/components/ui/step-screen'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { isWebsiteTemplate, siteAddress } from '@/lib/config/website'
import { getSetupState } from '@/lib/data/setup'
import { getWebsitePreview } from '@/lib/data/website'
import { getTranslator } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

export const metadata: Metadata = { title: 'Website preview', robots: { index: false } }

/**
 * "तुमची website अशी दिसेल" (master prompt 9, UI rule 9): the page built from the owner's saved profile right now,
 * before anything is public. "हे बरोबर आहे" freezes it as the approved snapshot; "बदला" goes back to the details.
 */
export default async function WebsitePreviewPage() {
  const [{ profile }, state] = await Promise.all([requireOnboardedBusiness(), getSetupState()])
  if (!state?.website) redirect('/dashboard/setup/website')
  const t = getTranslator(profile?.preferred_language)
  const content = await getWebsitePreview(profile?.preferred_language ?? null)
  if (!content) redirect('/dashboard/setup/website')
  const site = state.website
  const template = isWebsiteTemplate(site.template) ? site.template : 'classic'

  return (
    <div className="flex flex-col gap-4">
      <Link href="/dashboard/setup/website" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
        <ArrowLeft aria-hidden className="size-4" />
        {t('setup.step.WEBSITE.title')}
      </Link>
      <header>
        <h1 className="font-display text-2xl font-bold">{t('setup.website.previewTitle')}</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Eye aria-hidden className="size-4" />
          {t('setup.website.previewHelp', { address: siteAddress(site.slug) })}
        </p>
      </header>

      {/* A phone-sized frame showing the page exactly as visitors will see it. */}
      <div className="mx-auto w-full max-w-md overflow-hidden rounded-3xl border-4 border-foreground/80 shadow-card">
        <div lang="en" className="truncate bg-muted px-3 py-1.5 text-center text-xs text-muted-foreground">
          {siteAddress(site.slug)}
        </div>
        <div className="max-h-[70dvh] overflow-y-auto overscroll-contain">
          <ShopSite content={content} template={template} t={getTranslator(content.language)} />
        </div>
      </div>

      <BottomActionBar aboveNav>
        <Link href="/dashboard/my-dukaan" className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
          <PencilLine aria-hidden className="size-5" />
          {t('setup.website.change')}
        </Link>
        <ApproveWebsiteButton again={Boolean(site.approved_at)} />
      </BottomActionBar>
    </div>
  )
}
