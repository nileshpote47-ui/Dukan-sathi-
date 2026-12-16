import type { Metadata } from 'next'
import Link from 'next/link'
import { Store } from 'lucide-react'
import { JoinForm, type JoinWords } from '@/components/join/join-form'
import { siteConfig } from '@/lib/config/site'
import { whatsAppSendLink } from '@/lib/customers/offer'
import { getJoinShop } from '@/lib/data/join'
import { getTranslator } from '@/lib/i18n'
import { getPublicPageLanguage } from '@/lib/i18n/public-language'

type Props = { params: Promise<{ code: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const shop = await getJoinShop((await params).code)
  return { title: shop?.shopName ?? siteConfig.name, robots: { index: false, follow: false } }
}

/**
 * The shop's join page behind the "join for offers" QR (competitor features stage 33, owner's request 2026-12-16).
 * A customer who scans the QR types their own number and taps "yes": that tap is their consent, and they are added to
 * the shop's "माझे ग्राहक" by customer_join() on the server (source qr_join). In the shop's post language, since the
 * shop's customers read it. Nothing is sent to the customer by the app; the shop sends offers from its own WhatsApp.
 */
export default async function JoinPage({ params }: Props) {
  const shop = await getJoinShop((await params).code)

  if (!shop) {
    const { locale } = await getPublicPageLanguage()
    const t = getTranslator(locale)
    return (
      <Shell footer={t('join.page.madeWith', { name: siteConfig.name })} privacy={t('legal.link.privacy')} promise={t('legal.link.promise')}>
        <div className="flex flex-col gap-2 text-center" data-testid="join-gone">
          <h1 className="font-display text-2xl font-bold">{t('join.page.gone')}</h1>
          <p className="text-muted-foreground">{t('join.page.goneHelp')}</p>
        </div>
      </Shell>
    )
  }

  const t = getTranslator(shop.language)
  const words: JoinWords = {
    phone: t('join.page.phone'),
    phoneHelp: t('join.page.phoneHelp'),
    name: t('join.page.name'),
    submit: t('join.page.submit'),
    sending: t('join.page.sending'),
    consent: t('join.page.consent', { shop: shop.shopName }),
    joinedTitle: t('join.page.joinedTitle'),
    joinedBody: t('join.page.joinedBody', { shop: shop.shopName }),
    sayHello: t('join.page.sayHello'),
    sayHelloHelp: t('join.page.sayHelloHelp'),
    badPhone: t('join.page.badPhone'),
    badName: t('join.page.badName'),
    full: t('join.page.full'),
    limited: t('join.page.limited'),
    unavailable: t('join.page.unavailable'),
    offline: t('join.page.offline'),
    gone: t('join.page.gone'),
  }
  const helloLink = shop.number ? whatsAppSendLink(shop.number, t('ready.join.message', { shop: shop.shopName })) : null

  return (
    <Shell
      lang={shop.language}
      footer={t('join.page.madeWith', { name: siteConfig.name })}
      privacy={t('legal.link.privacy')}
      promise={t('legal.link.promise')}
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Store aria-hidden className="size-7" />
        </span>
        <h1 className="font-display text-2xl font-bold break-words" data-testid="join-shop">
          {shop.shopName}
        </h1>
        {shop.place && <p className="text-muted-foreground">{shop.place}</p>}
        <p className="text-lg font-semibold">{t('join.page.lead')}</p>
      </div>
      <JoinForm code={shop.code} words={words} helloLink={helloLink} />
    </Shell>
  )
}

function Shell({
  children,
  footer,
  privacy,
  promise,
  lang,
}: {
  children: React.ReactNode
  footer: string
  privacy: string
  promise: string
  lang?: string
}) {
  return (
    <main lang={lang} className="flex min-h-dvh flex-col items-center bg-muted/40 px-4 py-8">
      <div className="flex w-full max-w-md flex-col gap-6 rounded-3xl border bg-card p-5 shadow-sm sm:p-6">{children}</div>
      <footer className="mt-6 flex flex-col items-center gap-1 text-center text-sm text-muted-foreground">
        <p>{footer}</p>
        <p>
          <Link href="/privacy" className="underline underline-offset-4">
            {privacy}
          </Link>
          {' · '}
          <Link href="/promise" className="underline underline-offset-4">
            {promise}
          </Link>
        </p>
      </footer>
    </main>
  )
}
