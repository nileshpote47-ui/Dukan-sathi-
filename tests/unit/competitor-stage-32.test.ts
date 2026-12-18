import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { FESTIVAL_OFFER_DAYS_BEFORE } from '@/lib/config/customers'
import {
  LOCAL_EVENT_AHEAD_DAYS,
  LOCAL_EVENT_DAYS_MAX,
  LOCAL_EVENT_EARLIEST,
  LOCAL_EVENT_NAME_MAX,
  LOCAL_EVENT_NAME_MIN,
  LOCAL_EVENTS_MAX,
  LOCAL_EVENTS_PATH,
} from '@/lib/config/local-events'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { festivalOfferMessage } from '@/lib/customers/festival-offer'
import {
  cleanEventName,
  eventLength,
  eventRangeProblem,
  eventsForOffer,
  eventWhen,
  isCalendarDay,
  lastStartDay,
  type LocalEvent,
  upcomingEvents,
} from '@/lib/customers/local-events'
import { offerText } from '@/lib/customers/offer'
import { LOG_OUT_PREFIXES } from '@/lib/drafts/store'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { decodeMessage } from '@/lib/validation/messages'
import { localEventAddSchema } from '@/lib/validation/local-events'

/*
 * Competitor features, stage 32 (owner's report feature 11 "जत्रा, उत्सवानुसार offer सूचना"; owner's choice 2026-12-16):
 * the shop's own local fairs and festivals, noted by the owner (name in their own words + days). From
 * FESTIVAL_OFFER_DAYS_BEFORE days before until the last day, the festival-offer maker makes the picture and the
 * message for customers. The app never suggests fairs, dates or offers, and sends nothing itself.
 */

const TODAY = '2026-12-16'
const LANGS = { en, mr, hi } as const
const read = (path: string) => readFileSync(path, 'utf8')
const MIGRATION = read('supabase/migrations/20261216115558_local_events.sql')

const day = (n: number) => new Date(Date.parse(`${TODAY}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
const event = (id: string, name: string, from: number, to = from): LocalEvent => ({ id, name, startsOn: day(from), endsOn: day(to) })

describe('the limits match the database', () => {
  it('name length, days, ahead, per shop and earliest day', () => {
    expect(MIGRATION).toContain(`char_length(name) between ${LOCAL_EVENT_NAME_MIN} and ${LOCAL_EVENT_NAME_MAX}`)
    expect(MIGRATION).toContain(`ends_on - starts_on <= ${LOCAL_EVENT_DAYS_MAX - 1}`)
    expect(MIGRATION).toContain(`today + ${LOCAL_EVENT_AHEAD_DAYS}`)
    expect(MIGRATION).toContain(`at most ${LOCAL_EVENT_AHEAD_DAYS} days ahead`)
    expect(MIGRATION).toContain(`) > ${LOCAL_EVENTS_MAX}`)
    expect(MIGRATION).toContain(`at most ${LOCAL_EVENTS_MAX} local events ahead`)
    expect(MIGRATION).toContain(`starts_on >= date '${LOCAL_EVENT_EARLIEST}'`)
  })

  it('the service reads every database refusal as its rule', () => {
    const service = read('lib/services/local-events.ts')
    expect(service).toContain(`at most ${LOCAL_EVENTS_MAX} local events`)
    expect(MIGRATION).toContain('A local event that is over cannot be noted')
    expect(service).toContain("'is over'")
    expect(service).toContain(`'${LOCAL_EVENT_AHEAD_DAYS} days ahead'`)
    expect(MIGRATION).toContain('constraint local_events_days_check')
    expect(service).toContain("'local_events_days_check'")
  })

  it('an event is never changed in place, and only the owner reads it', () => {
    expect(MIGRATION).toContain('grant select, insert, delete on public.local_events to authenticated')
    expect(MIGRATION).not.toMatch(/grant[^;]*update[^;]*local_events/i)
    expect(MIGRATION).toContain('revoke all on public.local_events from anon, authenticated')
    expect(MIGRATION).toContain('enable row level security')
  })

  it('the numbers in the words are the limits', () => {
    for (const words of Object.values(LANGS)) {
      expect(words['jatra.add.tooLong']).toContain(String(LOCAL_EVENT_DAYS_MAX))
      expect(words['jatra.add.tooMany']).toContain(String(LOCAL_EVENTS_MAX))
    }
  })
})

describe('names and days', () => {
  it('tidies the name to one line, the way the database wants it', () => {
    expect(cleanEventName('  खंडोबा   यात्रा \n')).toBe('खंडोबा यात्रा')
    expect(cleanEventName('Gram\tutsav')).toBe('Gram utsav')
  })

  it('knows real days and lengths', () => {
    expect(isCalendarDay('2026-02-28')).toBe(true)
    expect(isCalendarDay('2026-02-30')).toBe(false)
    expect(isCalendarDay('16-12-2026')).toBe(false)
    expect(eventLength('2026-12-20', '2026-12-20')).toBe(1)
    expect(eventLength('2026-12-20', '2026-12-22')).toBe(3)
    expect(lastStartDay(TODAY)).toBe(day(LOCAL_EVENT_AHEAD_DAYS))
  })

  it('refuses the same days as the database', () => {
    expect(eventRangeProblem(day(3), day(5), TODAY)).toBeNull()
    expect(eventRangeProblem(day(-2), day(0), TODAY)).toBeNull()
    expect(eventRangeProblem(day(0), day(LOCAL_EVENT_DAYS_MAX - 1), TODAY)).toBeNull()
    expect(eventRangeProblem(day(LOCAL_EVENT_AHEAD_DAYS), day(LOCAL_EVENT_AHEAD_DAYS), TODAY)).toBeNull()
    expect(eventRangeProblem(day(-3), day(-1), TODAY)?.key).toBe('jatra.add.over')
    expect(eventRangeProblem(day(0), day(LOCAL_EVENT_DAYS_MAX), TODAY)?.key).toBe('jatra.add.tooLong')
    expect(eventRangeProblem(day(5), day(4), TODAY)).toEqual({ field: 'endsOn', key: 'jatra.add.endBeforeStart' })
    expect(eventRangeProblem(day(LOCAL_EVENT_AHEAD_DAYS + 1), day(LOCAL_EVENT_AHEAD_DAYS + 1), TODAY)).toEqual({ field: 'startsOn', key: 'jatra.add.tooFar' })
    expect(eventRangeProblem('2026-02-30', '2026-03-01', TODAY)?.key).toBe('jatra.add.dayInvalid')
    expect(eventRangeProblem('2019-12-31', '2019-12-31', TODAY)?.key).toBe('jatra.add.dayInvalid')
  })
})

describe('which events can get an offer today', () => {
  const events = [
    event('far', 'Bail Pola Bazaar', 30),
    event('soon', 'खंडोबा यात्रा', 3, 5),
    event('edge', 'Gram Utsav', FESTIVAL_OFFER_DAYS_BEFORE),
    event('late', 'Haftabazar', FESTIVAL_OFFER_DAYS_BEFORE + 1),
    event('on', 'Ganga Mela', -2, 1),
    event('over', 'Old Fair', -5, -1),
  ]

  it('from the window before the first day until the last day, soonest first', () => {
    expect(eventsForOffer(events, TODAY).map((e) => [e.id, e.daysLeft])).toEqual([
      ['on', -2],
      ['soon', 3],
      ['edge', FESTIVAL_OFFER_DAYS_BEFORE],
    ])
  })

  it('lists every event that is not over, soonest first', () => {
    expect(upcomingEvents(events, TODAY).map((e) => e.id)).toEqual(['on', 'soon', 'edge', 'late', 'far'])
  })

  it('says when, in the owner language', () => {
    const t = getTranslator('mr')
    const [on, soon] = eventsForOffer(events, TODAY)
    expect(eventWhen(on, t)).toBe(mr['jatra.ongoing'])
    expect(eventWhen(soon, t)).toBe('3 दिवस बाकी')
    expect(eventWhen({ ...soon, daysLeft: 0 }, t)).toBe(mr['festOffer.today'])
  })
})

describe('the message keeps the owner words and adds nothing', () => {
  it('approved wish around the owner name, the owner offer word for word, the shop and the stop line', () => {
    const pt = getTranslator('mr')
    const wish = pt('jatra.wish', { event: 'खंडोबा यात्रा' })
    expect(wish).toBe('खंडोबा यात्रा निमित्त हार्दिक शुभेच्छा')
    const body = festivalOfferMessage({ wish, offer: '  जत्रेच्या  दिवशी सगळ्या बियाण्यांवर 5% सूट ', shop: 'Shree Krishi Seva Kendra' })
    expect(body).toBe('खंडोबा यात्रा निमित्त हार्दिक शुभेच्छा!\n\nजत्रेच्या दिवशी सगळ्या बियाण्यांवर 5% सूट\n\n— Shree Krishi Seva Kendra')
    const full = offerText(body, pt('customers.send.optOutLine'))
    expect(full.startsWith(body)).toBe(true)
    expect(full).toContain(pt('customers.send.optOutLine'))
    // Nothing can be sent without the owner's own offer.
    expect(festivalOfferMessage({ wish, offer: '   ', shop: 'Shop' })).toBe('')
  })

  it('every language has the wish frame with the name in it', () => {
    for (const words of Object.values(LANGS)) expect(words['jatra.wish']).toContain('{event}')
  })
})

describe('the server checks again', () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(`${TODAY}T06:00:00Z`))
  })
  afterAll(() => vi.useRealTimers())

  const problem = (input: unknown) => {
    const result = localEventAddSchema.safeParse(input)
    return result.success ? null : decodeMessage(result.error.issues[0].message).key
  }

  it('a one-day event ends on its first day, and the name is tidied', () => {
    expect(localEventAddSchema.parse({ name: ' खंडोबा  यात्रा ', startsOn: day(3), endsOn: '' })).toEqual({ name: 'खंडोबा यात्रा', startsOn: day(3), endsOn: day(3) })
    expect(localEventAddSchema.parse({ name: 'Gram Utsav', startsOn: day(3) })).toEqual({ name: 'Gram Utsav', startsOn: day(3), endsOn: day(3) })
  })

  it('refuses names and days the database refuses', () => {
    expect(problem({ name: 'x', startsOn: day(3) })).toBe('validation.tooShort')
    expect(problem({ name: 'x'.repeat(LOCAL_EVENT_NAME_MAX + 1), startsOn: day(3) })).toBe('validation.tooLong')
    expect(problem({ name: '   ', startsOn: day(3) })).toBe('validation.required')
    expect(problem({ name: 'Fair', startsOn: '' })).toBe('jatra.add.dayInvalid')
    expect(problem({ name: 'Fair', startsOn: day(-3), endsOn: day(-1) })).toBe('jatra.add.over')
    expect(problem({ name: 'Fair', startsOn: day(0), endsOn: day(LOCAL_EVENT_DAYS_MAX) })).toBe('jatra.add.tooLong')
    expect(problem({ name: 'Fair', startsOn: day(LOCAL_EVENT_AHEAD_DAYS + 1) })).toBe('jatra.add.tooFar')
  })
})

describe('how the page works', () => {
  const page = read('app/dashboard/customers/jatra/page.tsx')
  const actions = read('app/dashboard/customers/jatra/actions.ts')

  it('lives under the customers pages and every plan sees it', () => {
    expect(LOCAL_EVENTS_PATH).toBe('/dashboard/customers/jatra')
    expect(page).not.toContain('proOnly')
    expect(read('components/customers/local-event-calendar-card.tsx')).toContain('LOCAL_EVENTS_PATH')
    expect(read('app/dashboard/customers/festival/page.tsx')).toContain('LOCAL_EVENTS_PATH')
    expect(read('app/dashboard/page.tsx')).toContain('<LocalEventOfferHomeCard t={t} />')
    expect(read('app/dashboard/page.tsx')).toContain('<LocalEventOfferHomeCard t={t} />')
  })

  it('no AI, no credits, nothing sent by the app', () => {
    for (const file of [page, actions, read('lib/services/local-events.ts'), read('components/customers/local-event-forms.tsx')]) {
      expect(file).not.toMatch(/services\/ai|withUsage|reserveUsage|services\/whatsapp|synqora/i)
    }
  })

  it('every action re-checks the session, validates and is rate limited', () => {
    expect(actions.match(/await requireOnboardedBusiness\(\)/g)).toHaveLength(2)
    expect(actions.match(/allowRequest\('local_event'\)/g)).toHaveLength(2)
    expect(actions).toContain('localEventAddSchema.safeParse')
    expect(actions).toContain('localEventIdSchema.safeParse')
    expect(RATE_LIMITS.local_event).toBeDefined()
  })

  it('only customers who still want messages, with the stop line; the phone keys go on Log out', () => {
    expect(page).toContain('.filter((c) => !c.opted_out_at)')
    expect(page).toContain("optOutLine={pt('customers.send.optOutLine')}")
    expect(page).toContain('draftPrefix="ds-jatra-offer-"')
    expect(page).toContain('sentKey="ds-jatra-offer-sent"')
    expect(LOG_OUT_PREFIXES).toContain('ds-jatra-')
  })

  it('the festival page keeps its own phone keys', () => {
    const maker = read('components/customers/festival-offer-maker.tsx')
    expect(maker).toContain("const FESTIVAL_DRAFT_PREFIX = 'ds-fest-offer-'")
    expect(maker).toContain("const SENT_KEY = 'ds-fest-offer-sent'")
  })
})

describe('words', () => {
  it('every jatra word is in all three languages with the same placeholders', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('jatra.'))
    expect(keys.length).toBeGreaterThanOrEqual(30)
    for (const key of keys) {
      const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
      const english = (en as Record<string, string>)[key]
      for (const words of [mr, hi] as Record<string, string | undefined>[]) {
        expect(words[key], key).toBeTruthy()
        expect(holes(words[key] ?? ''), key).toEqual(holes(english))
      }
    }
  })
})
