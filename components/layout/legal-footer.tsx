import Link from 'next/link'
import { LEGAL_LINKS, siteConfig } from '@/lib/config/site'

/** Footer for public pages: the policy pages and the support email. */
export function LegalFooter() {
  return (
    <footer className="mt-auto border-t border-border pt-4 text-sm text-muted-foreground">
      <nav aria-label="Policies" className="flex flex-wrap items-center gap-x-4">
        {LEGAL_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="min-h-11 content-center underline-offset-4 hover:underline">
            {link.label}
          </Link>
        ))}
      </nav>
      <p className="flex flex-wrap items-center gap-x-4">
        <span className="min-h-11 content-center">
          © 2026 {siteConfig.name}
          {siteConfig.legalName && ` · ${siteConfig.legalName}`}
        </span>
        {siteConfig.supportEmail && (
          <a href={`mailto:${siteConfig.supportEmail}`} className="min-h-11 content-center underline-offset-4 hover:underline">
            {siteConfig.supportEmail}
          </a>
        )}
      </p>
    </footer>
  )
}
