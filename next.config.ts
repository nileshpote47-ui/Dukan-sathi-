import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Cache Components is off on purpose: every dashboard page reads the auth cookie
  // and must render per request. See docs/ARCHITECTURE.md ("Rendering and caching").
  cacheComponents: false,
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Posters and photos are uploaded through Server Actions. Files are capped at 3.5 MB
      // (MEDIA_MAX_BYTES) and checked on the server; Vercel allows at most 4.5 MB per request.
      bodySizeLimit: '4mb',
    },
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // Baseline CSP: no plugins, no <base> hijacking, no framing, HTTPS only. Scripts are not
          // restricted yet (Razorpay checkout, Meta/Google flows and Next.js inline scripts would
          // need nonces); see docs/SECURITY.md.
          // upgrade-insecure-requests only on Vercel (HTTPS): on a local http server it would send the browser to
          // https://localhost and break local runs and end-to-end tests.
          {
            key: 'Content-Security-Policy',
            value: `object-src 'none'; base-uri 'self'; frame-ancestors 'none'${process.env.VERCEL ? '; upgrade-insecure-requests' : ''}`,
          },
          // HTTPS only (Vercel serves HTTPS; browsers ignore this header on plain HTTP/localhost).
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
      {
        // Background music for reels (lib/config/music.ts): file names carry the version, so a phone may keep them.
        source: '/music/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // The service worker that shows reminder notifications (competitor features stage 7): always fetched fresh
        // so a fix reaches phones at once, and allowed to load nothing but itself.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ]
  },
}

export default nextConfig
