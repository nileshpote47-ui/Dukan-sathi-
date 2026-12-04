import { getImageProps } from 'next/image'
import Link from 'next/link'
import { siteConfig } from '@/lib/config/site'
import wordmarkDark from '@/public/brand/logo-wordmark-dark.png'
import wordmark from '@/public/brand/logo-wordmark.png'

// The owner's logo (docs/brand/source-logo-horizontal.png). Dark mode swaps in a copy with light letters;
// <picture> lets the browser download only the one it shows.
const HEIGHT = 40
const common = { alt: siteConfig.name, height: HEIGHT, width: Math.round((HEIGHT * wordmark.width) / wordmark.height) }

export function Logo({ href = '/' }: { href?: string }) {
  const {
    props: { srcSet: darkSrcSet },
  } = getImageProps({ ...common, src: wordmarkDark })
  const { props: light } = getImageProps({ ...common, src: wordmark })

  return (
    <Link href={href} className="inline-flex min-h-11 shrink-0 items-center rounded-xl focus-visible:outline-2 focus-visible:outline-ring">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={darkSrcSet} />
        <img {...light} alt={siteConfig.name} className="h-10 w-auto" />
      </picture>
    </Link>
  )
}
