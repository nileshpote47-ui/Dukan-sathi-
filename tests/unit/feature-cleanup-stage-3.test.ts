import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { activeTabFor, DASHBOARD_NAV, MERGED_SECTIONS, navItemFor } from '@/lib/config/navigation'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'

/* Feature cleanup stage 3 (owner's choices 2026-12-17, started 2026-12-18): the seven merges. */

const read = (path: string) => readFileSync(path, 'utf8')

describe('one app instead of Lite and Pro', () => {
  it('has no mode code, switch or "this is in Pro" screen left', () => {
    for (const path of ['lib/modes', 'components/modes', 'components/lite', 'app/dashboard/mode-actions.ts', 'components/ui/mode-switch.tsx']) {
      expect(existsSync(path), path).toBe(false)
    }
    expect(read('app/dashboard/layout.tsx')).not.toMatch(/ModeSwitch|getModeState/)
    expect(read('app/dashboard/page.tsx')).toContain('<SetupNextCard')
    expect(read('app/dashboard/calendar/page.tsx')).not.toContain('proOnly')
  })

  it('keeps Help in the menu', () => {
    expect(DASHBOARD_NAV.find((item) => item.href === '/dashboard/help')).toMatchObject({ labelKey: 'nav.help' })
  })
})

describe('merged sections', () => {
  it('photos are a tab of my posts and the weekly summary a tab of my numbers', () => {
    expect(MERGED_SECTIONS).toEqual({ '/dashboard/media': '/dashboard/content', '/dashboard/week': '/dashboard/analytics' })
    for (const href of Object.keys(MERGED_SECTIONS)) expect(DASHBOARD_NAV.map((item) => item.href)).not.toContain(href)
    expect(navItemFor('/dashboard/media/123')?.href).toBe('/dashboard/content')
    expect(navItemFor('/dashboard/week')?.href).toBe('/dashboard/analytics')
    expect(activeTabFor('/dashboard/media')).toBe('/dashboard/create')
    expect(activeTabFor('/dashboard/week')).toBe('/dashboard/my-dukaan')
    for (const path of ['app/dashboard/content/page.tsx', 'app/dashboard/media/page.tsx']) expect(read(path)).toContain("t('posts.tab.media')")
    for (const path of ['app/dashboard/analytics/page.tsx', 'app/dashboard/week/page.tsx']) expect(read(path)).toContain("t('hishob.tab.week')")
  })

  it('the local festival lives in the calendar, not on the customers page', () => {
    expect(read('app/dashboard/calendar/page.tsx')).toContain('<LocalEventCalendarCard')
    expect(read('app/dashboard/customers/page.tsx')).not.toContain('customers-jatra-link')
    expect(read('app/dashboard/customers/jatra/page.tsx')).toContain('href="/dashboard/calendar"')
  })

  it('has the new words in all three languages', () => {
    for (const key of ['nav.help', 'posts.tab.posts', 'posts.tab.media', 'hishob.tab.numbers', 'hishob.tab.week', 'calendar.localEvents.title', 'ready.festGreet.title']) {
      for (const [lang, words] of Object.entries({ en, mr, hi })) expect(words[key as keyof typeof en], `${lang} ${key}`).toBeTruthy()
    }
    expect(mr['nav.analytics']).toBe('माझा हिशोब')
    expect(mr['jatra.title']).toBe('माझ्या गावचा सण')
  })
})
