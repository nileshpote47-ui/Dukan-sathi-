import type { ReactNode } from 'react'
import { Logo } from '@/components/layout/logo'
import { LegalFooter } from '@/components/layout/legal-footer'
import { siteConfig } from '@/lib/config/site'

/** Layout for the public policy pages (English, the legal version). */
export function LegalPage({ title, updated = siteConfig.legalUpdated, children }: { title: string; updated?: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-6">
      <header>
        <Logo />
      </header>
      <main className="py-8">
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Last updated: {updated}</p>
        <div className="mt-6 flex flex-col gap-4 leading-relaxed [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
      </main>
      <LegalFooter />
    </div>
  )
}

/** "write to us at <email>" or, before the email is configured, the in-app route. */
export function ContactLine() {
  return siteConfig.supportEmail ? (
    <>
      write to <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>
    </>
  ) : (
    <>contact the Dukaan Sathi team (support email coming soon)</>
  )
}

/** Who runs Dukaan Sathi and how to reach them. Only the details that are configured are shown. */
export function ContactDetails() {
  const { supportEmail, supportPhone, legalName, businessAddress } = siteConfig
  return (
    <dl className="grid gap-y-1 rounded-2xl border border-border p-4 sm:grid-cols-[auto_1fr] sm:gap-x-6 sm:gap-y-3 [&_dd]:mb-2 sm:[&_dd]:mb-0 [&_dt]:font-semibold">
      <dt>Service</dt>
      <dd>{siteConfig.name}</dd>
      {legalName && (
        <>
          <dt>Operated by</dt>
          <dd>{legalName}</dd>
        </>
      )}
      <dt>Email</dt>
      <dd>{supportEmail ? <a href={`mailto:${supportEmail}`}>{supportEmail}</a> : 'Coming soon'}</dd>
      {supportPhone && (
        <>
          <dt>Phone / WhatsApp</dt>
          <dd>
            <a href={`tel:${supportPhone.replace(/[^\d+]/g, '')}`}>{supportPhone}</a>
          </dd>
        </>
      )}
      {businessAddress && (
        <>
          <dt>Address</dt>
          <dd className="whitespace-pre-line">{businessAddress}</dd>
        </>
      )}
    </dl>
  )
}
