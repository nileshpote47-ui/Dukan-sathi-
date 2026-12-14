import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ShopSite, ShopSiteClosed } from '@/components/site/shop-site'
import { VisitCounter } from '@/components/site/visit-counter'
import { siteUrlFor } from '@/lib/config/website'
import { getPublicSite } from '@/lib/data/public-site'
import { getTranslator } from '@/lib/i18n'

/*
 * A shop's public one-page website (Phase 10, Stage D), served at <slug>.dukaansathi.co.in (proxy.ts rewrites the
 * shop's address here). Shows ONLY the snapshot the owner approved; a closed website shows no shop details.
 */

export async function generateMetadata({ params }: PageProps<'/site/[slug]'>): Promise<Metadata> {
  const { slug } = await params
  const site = await getPublicSite(slug)
  if (!site) return { title: 'Not found', robots: { index: false } }
  if (site.status === 'CLOSED') return { title: getTranslator('mr')('site.closedTitle'), robots: { index: false } }
  const { content } = site
  const description = (content.tagline ?? content.description ?? content.address ?? '').slice(0, 160)
  return {
    title: { absolute: content.name },
    description,
    alternates: { canonical: siteUrlFor(slug) },
    openGraph: { type: 'website', title: content.name, description, url: siteUrlFor(slug), ...(content.logoUrl ? { images: [content.logoUrl] } : {}) },
    icons: content.logoUrl ? { icon: content.logoUrl } : undefined,
  }
}

export default async function ShopSitePage({ params }: PageProps<'/site/[slug]'>) {
  const { slug } = await params
  const site = await getPublicSite(slug)
  if (!site) notFound()
  if (site.status === 'CLOSED') return <ShopSiteClosed t={getTranslator('mr')} />
  return (
    <>
      <ShopSite content={site.content} template={site.template} t={getTranslator(site.content.language)} />
      {/* Competitor features stage 16: counts the visit (one phone once a day; nothing about the visitor is kept). */}
      <VisitCounter slug={slug} />
    </>
  )
}
