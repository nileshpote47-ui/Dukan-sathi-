import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { FontWarmup } from '@/components/layout/font-warmup'
import { BRAND_COLORS, publicSiteUrl, siteConfig } from '@/lib/config/site'
import { FONT_CHOICE_SCRIPT } from '@/lib/fonts'
// Three font files cover the whole app (~100 KB each in Devanagari): Mukta 400 and 600, Baloo 2 700 for headings.
// "medium" (500) falls back to 400 and "bold" (700) to 600 — they look almost the same and save ~200 KB on slow phones.
import '@fontsource/mukta/400.css'
import '@fontsource/mukta/600.css'
import '@fontsource/baloo-2/700.css'
import './globals.css'

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  metadataBase: new URL(publicSiteUrl()),
  applicationName: siteConfig.name,
  openGraph: {
    type: 'website',
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    locale: 'en_IN',
  },
  twitter: { card: 'summary', title: siteConfig.name, description: siteConfig.description },
  formatDetection: { telephone: false },
  // Installed on an iPhone home screen: opens in its own window with the app's name.
  appleWebApp: { capable: true, title: siteConfig.name, statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Browser bar and the installed app's status bar in the logo's green.
  themeColor: BRAND_COLORS.green,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The font script adds `brand-fonts` to <html> before the first paint (stage 13), hence suppressHydrationWarning.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FONT_CHOICE_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        {children}
        <FontWarmup />
      </body>
    </html>
  )
}
