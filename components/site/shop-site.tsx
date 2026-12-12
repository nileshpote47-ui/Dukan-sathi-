import { Clock, MapPin, MessageCircle, Navigation, Phone, Star, Store } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import type { WebsiteTemplate } from '@/lib/config/website'
import type { MessageKey, Translate } from '@/lib/i18n'
import { intlLocale } from '@/lib/utils/datetime'
import { formatClock } from '@/lib/utils/datetime'
import { orderLink, phoneDigits, type SiteContent } from '@/lib/website/content'

/*
 * The one-page shop website (Phase 10, Stage D). Renders ONLY the given content (the preview's content or the
 * approved snapshot) — never reads the database. Light colours on purpose: it is the shop's page, not the app.
 * Mobile first; every button is at least 48 px tall.
 */

const DEFAULT_PRIMARY = '#023f2e'
const DEFAULT_ACCENT = '#fe9f07'

/** Black or white text, whichever reads better on the colour (WCAG relative luminance). */
export function readableOn(hex: string): '#ffffff' | '#14110f' {
  const value = hex.replace('#', '')
  const channel = (i: number) => {
    const c = parseInt(value.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
  // Contrast with white vs with near-black; pick the larger.
  return (1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.0575 ? '#ffffff' : '#14110f')
}

function ActionLink({ href, icon, children, primary, style }: { href: string; icon: ReactNode; children: ReactNode; primary?: boolean; style?: CSSProperties }) {
  return (
    <a
      href={href}
      target={href.startsWith('http') ? '_blank' : undefined}
      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
      style={style}
      className={
        primary
          ? 'flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-base font-semibold shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2'
          : 'flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-black/10 bg-white px-4 text-base font-semibold text-[#14110f] shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2'
      }
    >
      {icon}
      {children}
    </a>
  )
}

export function ShopSite({ content, template, t }: { content: SiteContent; template: WebsiteTemplate; t: Translate }) {
  const bright = template === 'bright'
  const primary = content.colors.primary ?? DEFAULT_PRIMARY
  const accent = content.colors.accent ?? DEFAULT_ACCENT
  const heroBg = bright ? accent : primary
  const heroInk = readableOn(heroBg)
  const buttonBg = bright ? primary : accent
  const buttonInk = readableOn(buttonBg)
  const locale = intlLocale(content.language)
  const tel = content.phone ? `tel:+${phoneDigits(content.phone)}` : null
  const whatsapp = content.whatsapp ?? content.phone
  const wa = whatsapp ? `https://wa.me/${phoneDigits(whatsapp)}` : null
  // Competitor features stage 3: a WhatsApp order message per product or service, in the website's language.
  const orderHref = (item: string) => orderLink(whatsapp, t('site.orderMessage', { item, shop: content.name }))
  const category = content.category ? t(`category.${content.category}` as MessageKey) : null
  const year = new Date().getFullYear()

  return (
    <div lang={content.language} className={bright ? 'min-h-dvh bg-[#fff8ee] text-[#14110f]' : 'min-h-dvh bg-[#f7f7f5] text-[#14110f]'}>
      <header style={{ background: heroBg, color: heroInk }} className="px-4 pt-10 pb-8">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
          {content.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- the shop's own picture, public copy
            <img src={content.logoUrl} alt="" width={96} height={96} className="size-24 rounded-full border-4 border-white/80 bg-white object-cover shadow" />
          ) : (
            <span aria-hidden className="flex size-24 items-center justify-center rounded-full border-4 border-white/80 bg-white/20">
              <Store className="size-10" />
            </span>
          )}
          <h1 className="font-display text-3xl leading-tight font-bold break-words">{content.name}</h1>
          {(content.tagline || category) && <p className="text-lg opacity-90">{content.tagline ?? category}</p>}
          {content.address && (
            <p className="flex items-start justify-center gap-1.5 text-base opacity-90">
              <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
              <span>{content.address}</span>
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6">
        {(tel || wa || content.mapsUrl) && (
          <nav aria-label={t('site.contact')} className="-mt-12 flex flex-wrap gap-3">
            {tel && (
              <ActionLink href={tel} primary style={{ background: buttonBg, color: buttonInk }} icon={<Phone aria-hidden className="size-5" />}>
                {t('site.call')}
              </ActionLink>
            )}
            {wa && (
              <ActionLink href={wa} icon={<MessageCircle aria-hidden className="size-5" />}>
                {t('site.whatsapp')}
              </ActionLink>
            )}
            {content.mapsUrl && (
              <ActionLink href={content.mapsUrl} icon={<Navigation aria-hidden className="size-5" />}>
                {t('site.directions')}
              </ActionLink>
            )}
          </nav>
        )}

        {content.description && (
          <section aria-labelledby="site-about" className="rounded-3xl bg-white p-5 shadow-sm">
            <h2 id="site-about" className="font-display text-xl font-bold">
              {t('site.about')}
            </h2>
            <p className="mt-2 text-base leading-relaxed whitespace-pre-line">{content.description}</p>
          </section>
        )}

        {content.offerings.length > 0 && (
          <section aria-labelledby="site-offerings">
            <h2 id="site-offerings" className="mb-3 font-display text-xl font-bold">
              {t('site.offerings')}
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {content.offerings.map((o, i) => {
                const order = orderHref(o.name)
                return (
                  <li key={`${o.name}-${i}`} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm">
                    {o.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- the shop's own picture, public copy
                      <img src={o.photoUrl} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                    ) : (
                      <span aria-hidden style={{ background: `${primary}14` }} className="flex aspect-square w-full items-center justify-center">
                        <Store className="size-8 opacity-40" />
                      </span>
                    )}
                    <div className="flex flex-1 flex-col gap-2 p-3">
                      <div className="flex-1">
                        <p className="font-semibold break-words">{o.name}</p>
                        {o.price && <p className="text-sm text-[#4a4540]">{o.price}</p>}
                      </div>
                      {order && (
                        <a
                          href={order}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={t('site.orderAria', { item: o.name })}
                          style={{ background: buttonBg, color: buttonInk }}
                          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          <MessageCircle aria-hidden className="size-4 shrink-0" />
                          {t('site.order')}
                        </a>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {(content.hours || content.hoursText) && (
          <section aria-labelledby="site-hours" className="rounded-3xl bg-white p-5 shadow-sm">
            <h2 id="site-hours" className="flex items-center gap-2 font-display text-xl font-bold">
              <Clock aria-hidden className="size-5" />
              {t('site.hours')}
            </h2>
            {content.hours ? (
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-base">
                {content.hours.map((day, index) => (
                  <div key={index} className="contents">
                    <dt className="font-semibold">{t(`calendar.weekday.${index}` as MessageKey)}</dt>
                    <dd>{day ? `${formatClock(day.open, locale)} – ${formatClock(day.close, locale)}` : t('profile.hours.closed')}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-2 text-base whitespace-pre-line">{content.hoursText}</p>
            )}
          </section>
        )}

        {content.reviewUrl && (
          <section aria-labelledby="site-review" className="flex flex-col items-center gap-3 rounded-3xl bg-white p-5 text-center shadow-sm">
            <h2 id="site-review" className="font-display text-xl font-bold">
              {t('site.reviewTitle')}
            </h2>
            <ActionLink href={content.reviewUrl} primary style={{ background: buttonBg, color: buttonInk }} icon={<Star aria-hidden className="size-5" />}>
              {t('site.review')}
            </ActionLink>
          </section>
        )}
      </main>

      <footer className="mx-auto max-w-2xl px-4 pt-2 pb-10 text-center text-sm text-[#4a4540]">
        <p>
          © {year} {content.name}
        </p>
        <p className="mt-1">
          <a href="https://dukaansathi.co.in" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t('site.madeWith')}
          </a>
        </p>
      </footer>
    </div>
  )
}

/** A closed website (not renewed): no shop details at all (owner's decision 13). */
export function ShopSiteClosed({ t }: { t: Translate }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#f7f7f5] px-6 text-center text-[#14110f]">
      <Store aria-hidden className="size-12 opacity-50" />
      <h1 className="font-display text-2xl font-bold">{t('site.closedTitle')}</h1>
      <p className="max-w-sm text-base text-[#4a4540]">{t('site.closedBody')}</p>
    </div>
  )
}
