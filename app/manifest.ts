import type { MetadataRoute } from 'next'
import { siteConfig } from '@/lib/config/site'

// Lets owners install Dukaan Sathi on the phone like an app (Chrome "Install").
// Chrome refuses to install a manifest with display 'browser' ("This app cannot be installed"),
// so we use 'minimal-ui': an app window that still keeps back/reload, so Facebook/Google sign-in
// and Razorpay checkout (which open other sites) can always be left with Back.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    id: '/',
    start_url: '/dashboard',
    scope: '/',
    display: 'minimal-ui',
    background_color: '#f7f6f2',
    theme_color: '#0f766e',
    icons: [
      { src: '/brand/app-icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/app-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
