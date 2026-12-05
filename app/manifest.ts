import type { MetadataRoute } from 'next'
import { BRAND_COLORS, siteConfig } from '@/lib/config/site'

/**
 * Lets owners install Dukaan Sathi on the phone like an app (Chrome: "Install app"; iPhone: Add to Home Screen).
 * Chrome installs only apps that open in their own window (standalone); "browser" gave just a shortcut.
 * Facebook/Google sign-in and other sites open inside the app window with a small bar and come back to it;
 * the Razorpay payment window is part of the page. Maskable icons keep the logo inside the circle or
 * rounded square each phone cuts out.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/dashboard',
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: BRAND_COLORS.green,
    theme_color: BRAND_COLORS.green,
    categories: ['business', 'productivity'],
    icons: [
      { src: '/brand/app-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/app-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/brand/app-icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/brand/app-icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
