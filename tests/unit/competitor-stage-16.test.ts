import { readFileSync, readdirSync } from 'node:fs'
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES } from '@/lib/config/site'
import { VISIT_PATH, WEBSITE_VISITS_DAY_CAP, WEBSITE_VISITS_SINCE, ownerPhoneKey, visitDayKey, visitRoute } from '@/lib/config/website-visits'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { decideVisit, isLikelyVisit, monthStartKey, ownerSiteUrl, shiftDayKey, summarizeVisits, visitsFromKey, type VisitStore } from '@/lib/website/visits'
import { proxy } from '@/proxy'

/*
 * Competitor features stage 16: "Website ला किती लोक आले". One number per shop per India-time day, counted when a
 * person's browser really shows the shop's page (one phone once a day, the owner's phone never), shown only to the
 * owner: today, the last 7 days and this month. Nothing about the visitor is stored.
 */

const read = (path: string) => readFileSync(path, 'utf8')
const migration = () => {
  const file = readdirSync('supabase/migrations').find((name) => name.endsWith('_website_visits.sql'))
  if (!file) throw new Error('website visits migration missing')
  return read(`supabase/migrations/${file}`)
}
const KEYS = ['visits.title', 'visits.today', 'visits.week', 'visits.month', 'visits.how', 'visits.since', 'visits.none', 'visits.closed', 'visits.share', 'visits.shareText'] as const

const headers = (values: Record<string, string>) => new Headers(values)
const PHONE = 'Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'

function memoryStore(): VisitStore & { items: Map<string, string> } {
  const items = new Map<string, string>()
  return { items, get: (key) => items.get(key) ?? null, set: (key, value) => void items.set(key, value) }
}

describe('day keys', () => {
  it('moves across months and years', () => {
    expect(shiftDayKey('2026-12-14', -6)).toBe('2026-12-08')
    expect(shiftDayKey('2027-01-03', -6)).toBe('2026-12-28')
    expect(shiftDayKey('2028-03-01', -1)).toBe('2028-02-29')
    expect(monthStartKey('2026-12-14')).toBe('2026-12-01')
  })

  it('reads back to the 1st of the month or 6 days ago, whichever is earlier', () => {
    expect(visitsFromKey('2026-12-14')).toBe('2026-12-01')
    expect(visitsFromKey('2027-01-03')).toBe('2026-12-28')
  })
})

describe('summarizeVisits', () => {
  const rows = [
    { day: '2026-12-28', visits: 4 },
    { day: '2026-12-31', visits: 1 },
    { day: '2027-01-02', visits: 2 },
    { day: '2027-01-03', visits: 3 },
    { day: '2027-01-04', visits: 99 },
  ]

  it('adds today, the last 7 days (today included) and this calendar month', () => {
    expect(summarizeVisits(rows, '2027-01-03', '2026-12-20')).toEqual({ today: 3, week: 10, month: 5, since: null })
  })

  it('never counts a later day and never goes below zero', () => {
    expect(summarizeVisits([{ day: '2027-01-03', visits: -5 }, { day: '2027-01-04', visits: 7 }], '2027-01-03', null).today).toBe(0)
  })

  it('says when counting started inside the days shown (launch day, or the day the website went online)', () => {
    expect(summarizeVisits([], WEBSITE_VISITS_SINCE, '2026-11-01').since).toBe(WEBSITE_VISITS_SINCE)
    expect(summarizeVisits([], '2026-12-20', '2026-12-18').since).toBe('2026-12-18')
    expect(summarizeVisits([], '2027-02-10', '2026-12-18').since).toBeNull()
  })
})

describe('isLikelyVisit', () => {
  it('counts a phone browser on the shop page', () => {
    expect(isLikelyVisit(headers({ 'user-agent': PHONE, 'sec-fetch-site': 'same-origin' }))).toBe(true)
    expect(isLikelyVisit(headers({ 'user-agent': PHONE }))).toBe(true)
  })

  it('does not count robots, link previews or scripts', () => {
    for (const agent of [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'facebookexternalhit/1.1',
      'WhatsApp/2.23.20.0 A',
      'curl/8.5.0',
      'python-requests/2.31',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36',
      '',
    ]) {
      expect(isLikelyVisit(headers({ 'user-agent': agent })), agent).toBe(false)
    }
  })

  it('does not count another site calling in, or a page loaded ahead of time', () => {
    expect(isLikelyVisit(headers({ 'user-agent': PHONE, 'sec-fetch-site': 'cross-site' }))).toBe(false)
    expect(isLikelyVisit(headers({ 'user-agent': PHONE, 'sec-purpose': 'prefetch;prerender' }))).toBe(false)
    expect(isLikelyVisit(headers({ 'user-agent': PHONE, purpose: 'prefetch' }))).toBe(false)
  })
})

describe('decideVisit (the visitor\'s phone)', () => {
  it('counts one phone once a day', () => {
    const store = memoryStore()
    expect(decideVisit('ram-kirana', '', '2026-12-14', store)).toBe('count')
    expect(decideVisit('ram-kirana', '', '2026-12-14', store)).toBe('already')
    expect(decideVisit('ram-kirana', '?utm=x', '2026-12-15', store)).toBe('count')
    // Another shop on the same phone is its own count.
    expect(decideVisit('shyam-mobiles', '', '2026-12-15', store)).toBe('count')
    // Only the date is remembered.
    expect([...store.items.values()]).toEqual(['2026-12-15', '2026-12-15'])
  })

  it("never counts the owner's phone once they open the website from the app", () => {
    const store = memoryStore()
    expect(decideVisit('ram-kirana', '?from=owner', '2026-12-14', store)).toBe('owner-marked')
    expect(store.get(ownerPhoneKey('ram-kirana'))).toBe('1')
    expect(decideVisit('ram-kirana', '', '2026-12-14', store)).toBe('owner')
    expect(decideVisit('ram-kirana', '', '2026-12-20', store)).toBe('owner')
    expect(store.get(visitDayKey('ram-kirana'))).toBeNull()
  })

  it("the app's website link carries the owner's mark", () => {
    expect(ownerSiteUrl('ram-kirana')).toBe('https://ram-kirana.dukaansathi.co.in/?from=owner')
  })
})

describe('database and config agree', () => {
  it('the daily cap is the same in the table check, the function and the config', () => {
    const sql = migration()
    expect(WEBSITE_VISITS_DAY_CAP).toBe(5000)
    expect(sql).toContain(`check (visits between 0 and ${WEBSITE_VISITS_DAY_CAP})`)
    expect(sql).toContain(`where v.visits < ${WEBSITE_VISITS_DAY_CAP}`)
  })

  it('only the shop, the day and the number are stored; owners only read; visitors only call the counter', () => {
    const sql = migration()
    const table = sql.slice(sql.indexOf('create table public.shop_website_visits'), sql.indexOf(');', sql.indexOf('create table public.shop_website_visits')))
    expect(table).not.toMatch(/\b(ip|user_agent|agent|cookie|phone|referrer|address)\b/i)
    expect(sql).toContain('revoke all on public.shop_website_visits from anon, authenticated;')
    expect(sql).toContain('grant select on public.shop_website_visits to authenticated;')
    expect(sql).toMatch(/for select to authenticated using \(owner_id = \(select auth\.uid\(\)\)\)/)
    expect(sql).toContain("w.status = 'PUBLISHED'")
    expect(sql).toContain('grant execute on function public.website_count_visit(text) to anon, authenticated;')
  })
})

describe('shop address routing', () => {
  it('POST /visit on a shop address reaches the counting route; everything else is the shop page', async () => {
    const post = await proxy(new NextRequest('http://ram-kirana.localhost:3000/visit', { method: 'POST', headers: { host: 'ram-kirana.localhost:3000' } }))
    expect(new URL(post.headers.get('x-middleware-rewrite')!).pathname).toBe(visitRoute('ram-kirana'))
    const get = await proxy(new NextRequest('http://ram-kirana.localhost:3000/visit', { headers: { host: 'ram-kirana.localhost:3000' } }))
    expect(new URL(get.headers.get('x-middleware-rewrite')!).pathname).toBe('/site/ram-kirana')
    const other = await proxy(new NextRequest('http://ram-kirana.localhost:3000/anything', { method: 'POST', headers: { host: 'ram-kirana.localhost:3000' } }))
    expect(new URL(other.headers.get('x-middleware-rewrite')!).pathname).toBe('/site/ram-kirana')
    expect(VISIT_PATH).toBe('/visit')
    // Visitors are not signed in: the counting route must not send them to the login page.
    expect(PUBLIC_ROUTES).toContain('/api/site-visit')
  })
})

describe('screens', () => {
  it('words exist in English, Marathi and Hindi', () => {
    for (const key of KEYS) {
      expect(en[key], key).toBeTruthy()
      expect(mr[key], key).toBeTruthy()
      expect(hi[key], key).toBeTruthy()
      expect(mr[key], key).not.toBe(en[key])
    }
    expect(mr['visits.since']).toContain('{date}')
    expect(hi['visits.shareText']).toContain('{url}')
  })

  it('the public page counts the visit; the preview inside the app does not', () => {
    expect(read('app/site/[slug]/page.tsx')).toContain('<VisitCounter slug={slug} />')
    expect(read('app/dashboard/setup/preview/page.tsx')).not.toContain('VisitCounter')
  })

  it("the app opens the owner's website with the owner's mark; the card shows on My Dukaan (Lite and Pro) and the website step", () => {
    expect(read('app/dashboard/setup/[step]/page.tsx')).toContain('ownerSiteUrl(site.slug)')
    expect(read('components/setup/setup-journey.tsx')).toContain('ownerSiteUrl(website.slug)')
    expect(read('app/dashboard/my-dukaan/page.tsx')).toContain('<WebsiteVisitsCard')
    expect(read('components/lite/lite-my-dukaan.tsx')).toContain('<WebsiteVisitsCard')
    expect(read('app/dashboard/setup/[step]/page.tsx')).toContain('<WebsiteVisitsCard')
  })

  it('the counting route never logs or stores anything about the visitor', () => {
    const route = read('app/api/site-visit/[slug]/route.ts')
    expect(route).not.toMatch(/x-forwarded-for|x-real-ip|cookies\(|user-agent'\)\s*\)/i)
    expect(route).toContain("log.error('[site-visit] count', error.code)")
  })

  it('the privacy page explains the count', () => {
    expect(read('app/privacy/page.tsx')).toContain("People who open a shop&apos;s website")
  })
})
