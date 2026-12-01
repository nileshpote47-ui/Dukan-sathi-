import { describe, expect, it } from 'vitest'
import { canonicalRedirect } from '@/lib/utils/canonical-host'

const go = (href: string, method = 'GET', vercelEnv = 'production', siteUrl = 'https://dukaansathi.co.in') =>
  canonicalRedirect({ url: new URL(href), method, siteUrl, vercelEnv })

describe('old Vercel address → own domain', () => {
  it('moves page visits in production, keeping path and query', () => {
    expect(go('https://dukan-sathi-nine.vercel.app/dashboard/content?x=1')).toBe('https://dukaansathi.co.in/dashboard/content?x=1')
    expect(go('https://dukan-sathi-nine.vercel.app/')).toBe('https://dukaansathi.co.in/')
  })
  it('never moves API routes, form posts, previews, the own domain or when no site URL is set', () => {
    expect(go('https://dukan-sathi-nine.vercel.app/api/billing/webhook', 'GET')).toBeNull()
    expect(go('https://dukan-sathi-nine.vercel.app/api/publishing/run', 'POST')).toBeNull()
    expect(go('https://dukan-sathi-nine.vercel.app/login', 'POST')).toBeNull()
    expect(go('https://dukan-sathi-git-x.vercel.app/', 'GET', 'preview')).toBeNull()
    expect(go('https://dukaansathi.co.in/dashboard')).toBeNull()
    expect(go('https://dashboard.dukaansathi.co.in/')).toBeNull()
    expect(canonicalRedirect({ url: new URL('https://dukan-sathi-nine.vercel.app/'), method: 'GET', siteUrl: undefined, vercelEnv: 'production' })).toBeNull()
  })
})
