import type { MetadataRoute } from 'next'
import { siteConfig } from '@/lib/config/site'

// Lets owners add Dukaan Sathi to the phone home screen with the app icon.
// display 'browser' on purpose: Facebook/Google sign-in and Razorpay checkout open other sites,
// which a standalone window handles poorly on some phones.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: '/dashboard',
    display: 'browser',
    background_color: '#f7f6f2',
    theme_color: '#0f766e',
    icons: [
      { src: '/brand/app-icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/app-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
