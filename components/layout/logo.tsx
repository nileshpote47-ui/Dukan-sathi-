import Image, { getImageProps } from 'next/image'
import Link from 'next/link'
import { siteConfig } from '@/lib/config/site'
import wordmarkDark from '@/public/brand/logo-wordmark-dark.png'
import wordmark from '@/public/brand/logo-wordmark.png'

// The owner's logo (docs/brand/source-logo-horizontal.png). Dark mode swaps in a copy with light letters;
// <picture> lets the browser download only the one it shows. onDark: always the light letters (green header).
const HEIGHT = 40
const common = { alt: siteConfig.name, height: HEIGHT, width: Math.round((HEIGHT * wordmark.width) / wordmark.height) }

/** compact: a smaller wordmark on narrow phones, for headers that also hold the Lite | Pro switch and the bell. */
export function Logo({ href = '/', onDark = false, compact = false }: { href?: string; onDark?: boolean; compact?: boolean }) {
  const size = compact ? 'h-8 w-auto min-[400px]:h-10' : 'h-10 w-auto'
  const {
    props: { srcSet: darkSrcSet },
  } = getImageProps({ ...common, src: wordmarkDark })
  const { props: light } = getImageProps({ ...common, src: wordmark })

  return (
    <Link href={href} className="inline-flex min-h-11 shrink-0 items-center rounded-xl focus-visible:outline-2 focus-visible:outline-ring">
      {onDark ? (
        <Image {...common} src={wordmarkDark} alt={siteConfig.name} className={size} />
      ) : (
        <picture>
          <source media="(prefers-color-scheme: dark)" srcSet={darkSrcSet} />
          <img {...light} alt={siteConfig.name} className={size} />
        </picture>
      )}
    </Link>
  )
}
