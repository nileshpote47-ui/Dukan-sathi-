import Link from 'next/link'
import { LEGAL_LINKS, siteConfig } from '@/lib/config/site'
import type { MessageKey, Translate } from '@/lib/i18n'

/**
 * Footer for public pages: the policy pages and the support email. Link names follow the page's language when a
 * translator is given (home, pricing); the policy pages themselves are the English legal version.
 */
export function LegalFooter({ t }: { t?: Translate } = {}) {
  return (
    <footer className="mt-auto border-t border-border pt-4 text-sm text-muted-foreground">
      <nav aria-label={t ? t('legal.footerLabel') : 'Policies'} className="flex flex-wrap items-center gap-x-4">
        {LEGAL_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="min-h-11 content-center underline-offset-4 hover:underline">
            {t ? t(`legal.link.${link.key}` as MessageKey) : link.label}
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
