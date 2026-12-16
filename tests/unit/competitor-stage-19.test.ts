import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LANGUAGE_CODES } from '@/lib/config/languages'
import { hiddenPageTarget } from '@/lib/config/hidden'
import { DASHBOARD_NAV, liteTabFor } from '@/lib/config/navigation'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import { PUBLIC_ROUTES } from '@/lib/config/site'
import { SALES_MODES, STUDY_LANGUAGES, STUDY_LIMITS, STUDY_PATH, SYNQORA_STUDY_LIMITS } from '@/lib/config/synqora'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { PROFILE_RETURN_TARGETS, returnHref } from '@/lib/profile/journey'
import { INTAKE_KEYS, buildStudyIntake, studyLanguage, type StudyBusiness } from '@/lib/synqora/intake'
import { canAskAgain, istMonthBounds, studyState } from '@/lib/synqora/month'
import { signBody, signedHeaders, verifySignature } from '@/lib/synqora/signature'
import { marketStudySchema, startStudySchema, studyCallbackSchema } from '@/lib/validation/synqora'
import { mockSynqoraCalls, resetMockSynqora } from '@/services/synqora/providers/mock'

/*
 * Competitor features, stage 19 (owner's choice 2026-12-14): "Synqora अभ्यास", DukaanSathi's side. Only the shop's
 * business details go to Synqora, signed; the signed study comes back to a public callback route; one study per
 * India-time month; "लवकरच" until Synqora's address and shared secret are set.
 */

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  business: null as Record<string, unknown> | null,
  offerings: [] as { name: string }[],
}))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc: mocks.rpc }) }))
vi.mock('@/lib/auth/dal', () => ({
  getBusiness: async () => mocks.business,
  getProfile: async () => ({ preferred_language: 'mr' }),
}))
vi.mock('@/lib/data/offerings', () => ({ listOfferings: async () => mocks.offerings }))

const SECRET = 'synqora-shared-secret-0123456789abcdefghij'
const SERVER_SECRET = 'test-server-secret-0123456789abcdefghijklmnop'
const REQUEST_ID = '6f1c2c1e-1d55-4b2a-9d55-0d6f5a4f1b3e'
const MIGRATION = readdirSync('supabase/migrations').find((f) => f.endsWith('_synqora_studies.sql'))

const SHOP: StudyBusiness & Record<string, unknown> = {
  business_name: '  Shree   Ganesh Kirana ',
  description: 'Daily groceries,\n grains and oil since 2010',
  pincode: '413512',
  village: 'Ausa',
  taluka: 'Ausa',
  district: 'Latur',
  target_customers: 'Families in the village',
  // Never sent, even though the row has them:
  phone: '9876543210',
  whatsapp_number: '9876543210',
  email: 'owner@example.com',
  upi_id: 'owner@upi',
  owner_name: 'Ramesh',
  latitude: 18.25,
  longitude: 76.5,
}

const study = (over: Record<string, unknown> = {}) => ({
  basis: 'estimated',
  localAreaOverview: 'A small town market.',
  competitors: [{ name: 'Laxmi Stores', kind: 'local_shop', location: 'Main road', strengths: ['Old shop'], weaknesses: ['No delivery'], source: 'playbook' }],
  demandSignals: [{ signal: 'Oil demand in festivals', level: 'high', evidence: 'Seasonal', source: 'https://example.org/oil' }],
  searchInterest: [{ keyword: 'किराणा', language: 'mr', interest: 'medium', note: '' }],
  onlineDemand: 'Some people order online.',
  seasonality: ['Diwali'],
  customerNeeds: ['Home delivery'],
  gaps: [{ gap: 'No WhatsApp orders', impact: 'high', howToFill: 'Share the order link' }],
  opportunities: [{ title: 'WhatsApp orders', description: 'Take orders on WhatsApp', expectedImpact: 'high', effort: 'low' }],
  risks: ['Big chain opening'],
  sources: ['https://example.org/source'],
  ...over,
})

describe('what is sent to Synqora', () => {
  it('is only the shop business details, with Synqora field names', () => {
    const built = buildStudyIntake(SHOP, ['Rice', ' Toor  dal ', 'Rice', ''], 'both', 'hi')
    expect(built.ok).toBe(true)
    if (!built.ok) return
    expect(Object.keys(built.intake).sort()).toEqual([...INTAKE_KEYS].sort())
    expect(built.intake).toEqual({
      businessName: 'Shree Ganesh Kirana',
      description: 'Daily groceries, grains and oil since 2010',
      pincode: '413512',
      city: 'Latur',
      area: 'Ausa',
      salesMode: 'both',
      products: ['Rice', 'Toor dal'],
      customers: 'Families in the village',
      language: 'hi',
    })
    const sent = JSON.stringify(built.intake)
    for (const never of ['9876543210', 'owner@example.com', 'owner@upi', 'Ramesh', '18.25', '76.5']) expect(sent).not.toContain(never)
  })

  it('needs a description and a 6-digit pincode first', () => {
    expect(buildStudyIntake({ ...SHOP, description: '  ', pincode: '4135' }, [], 'offline', 'mr')).toEqual({ ok: false, missing: ['description', 'pincode'] })
    expect(buildStudyIntake({ ...SHOP, pincode: null }, [], 'offline', 'mr')).toEqual({ ok: false, missing: ['pincode'] })
  })

  it('cuts long words and lists, and joins village and taluka', () => {
    const many = Array.from({ length: 40 }, (_, i) => `Item ${i} ${'x'.repeat(100)}`)
    const built = buildStudyIntake({ ...SHOP, taluka: 'Nilanga', description: 'd'.repeat(1500) }, many, 'offline', 'mr')
    if (!built.ok) throw new Error('expected an intake')
    expect(built.intake.products).toHaveLength(30)
    expect(built.intake.products.every((item) => item.length <= 80)).toBe(true)
    expect(built.intake.description).toHaveLength(1000)
    expect(built.intake.area).toBe('Ausa, Nilanga')
  })

  it('studies in the owner app language, else Marathi', () => {
    expect(studyLanguage('en')).toBe('en')
    expect(studyLanguage('ta')).toBe('mr')
    expect(studyLanguage(null)).toBe('mr')
  })
})

describe('signing between DukaanSathi and Synqora', () => {
  const body = JSON.stringify({ requestId: REQUEST_ID, status: 'failed' })
  const now = Date.UTC(2026, 11, 14, 10, 0, 0)

  it('signs the time and the raw body with HMAC-SHA256', () => {
    const headers = signedHeaders(SECRET, body, now)
    expect(headers['x-synqora-timestamp']).toBe(String(now / 1000))
    expect(headers['x-synqora-signature']).toMatch(/^v1=[0-9a-f]{64}$/)
    expect(verifySignature(SECRET, headers['x-synqora-timestamp'], headers['x-synqora-signature'], body, now)).toEqual({ ok: true })
  })

  it('refuses a changed body, another secret, an old time and missing headers', () => {
    const headers = signedHeaders(SECRET, body, now)
    const ts = headers['x-synqora-timestamp']
    const sig = headers['x-synqora-signature']
    expect(verifySignature(SECRET, ts, sig, `${body} `, now)).toEqual({ ok: false, reason: 'mismatch' })
    expect(verifySignature(`${SECRET}x`, ts, sig, body, now)).toEqual({ ok: false, reason: 'mismatch' })
    expect(verifySignature(SECRET, ts, sig, body, now + 301_000)).toEqual({ ok: false, reason: 'stale' })
    expect(verifySignature(SECRET, ts, sig, body, now - 301_000)).toEqual({ ok: false, reason: 'stale' })
    expect(verifySignature(SECRET, null, sig, body, now)).toEqual({ ok: false, reason: 'missing' })
    expect(verifySignature(SECRET, 'soon', sig, body, now)).toEqual({ ok: false, reason: 'missing' })
    expect(verifySignature(SECRET, ts, 'v1=00', body, now)).toEqual({ ok: false, reason: 'mismatch' })
    expect(signBody(SECRET, 1, 'a')).not.toBe(signBody(SECRET, 2, 'a'))
  })
})

describe('the consent form and Synqora answers', () => {
  it('needs the consent tick and a listed way of selling', () => {
    expect(startStudySchema.safeParse({ salesMode: 'offline', consent: true }).success).toBe(true)
    expect(startStudySchema.safeParse({ salesMode: 'offline', consent: false }).success).toBe(false)
    expect(startStudySchema.safeParse({ salesMode: 'door', consent: true }).success).toBe(false)
  })

  it('keeps the study as written, cut to the limits, without unknown fields', () => {
    const parsed = marketStudySchema.parse(
      study({
        localAreaOverview: 'o'.repeat(5000),
        competitors: Array.from({ length: 20 }, (_, i) => ({ name: `Shop ${i}`, kind: 'local_shop', location: '', strengths: [], weaknesses: [], source: '' })),
        sources: Array.from({ length: 30 }, (_, i) => `https://example.org/${i}`),
        secretNote: 'not kept',
      }),
    )
    expect(parsed.localAreaOverview).toHaveLength(STUDY_LIMITS.text)
    expect(parsed.competitors).toHaveLength(STUDY_LIMITS.competitors)
    expect(parsed.sources).toHaveLength(STUDY_LIMITS.sources)
    expect('secretNote' in parsed).toBe(false)
  })

  it('refuses a study of another shape', () => {
    expect(marketStudySchema.safeParse(study({ basis: 'guessed' })).success).toBe(false)
    expect(marketStudySchema.safeParse(study({ gaps: [{ gap: 'x', impact: 'huge', howToFill: '' }] })).success).toBe(false)
    expect(studyCallbackSchema.safeParse({ requestId: 'not-a-uuid', status: 'ready' }).success).toBe(false)
  })
})

describe('when the study is on', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('is off ("लवकरच") without the shared secret, and http only with an https address', async () => {
    const { getSynqoraProviderId } = await import('@/services/synqora/provider')
    vi.stubEnv('SYNQORA_PROVIDER', '')
    vi.stubEnv('SYNQORA_SHARED_SECRET', '')
    vi.stubEnv('SYNQORA_URL', 'https://synqora.example.in')
    expect(getSynqoraProviderId()).toBeNull()
    vi.stubEnv('SYNQORA_SHARED_SECRET', 'too-short')
    expect(getSynqoraProviderId()).toBeNull()
    vi.stubEnv('SYNQORA_SHARED_SECRET', SECRET)
    expect(getSynqoraProviderId()).toBe('http')
    vi.stubEnv('SYNQORA_URL', 'http://synqora.example.in')
    expect(getSynqoraProviderId()).toBeNull()
    vi.stubEnv('SYNQORA_URL', 'https://synqora.example.in/?key=1')
    expect(getSynqoraProviderId()).toBeNull()
    vi.stubEnv('VERCEL_ENV', 'preview')
    vi.stubEnv('SYNQORA_URL', 'http://localhost:4000')
    expect(getSynqoraProviderId()).toBe('http')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(getSynqoraProviderId()).toBeNull()
  })

  it('uses the test provider only outside production', async () => {
    const { getSynqoraProviderId } = await import('@/services/synqora/provider')
    vi.stubEnv('SYNQORA_URL', '')
    vi.stubEnv('SYNQORA_SHARED_SECRET', SECRET)
    vi.stubEnv('SYNQORA_PROVIDER', 'mock')
    vi.stubEnv('VERCEL_ENV', 'preview')
    expect(getSynqoraProviderId()).toBe('mock')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(getSynqoraProviderId()).toBeNull()
  })
})

describe('the month', () => {
  // 14 December 2026, 15:30 India time.
  const now = new Date('2026-12-14T10:00:00Z')

  it('starts on the 1st, India time', () => {
    expect(istMonthBounds(now)).toEqual({ start: new Date('2026-11-30T18:30:00Z'), next: new Date('2026-12-31T18:30:00Z') })
    // 1 January 00:10 India time is already January.
    expect(istMonthBounds(new Date('2026-12-31T18:40:00Z')).start).toEqual(new Date('2026-12-31T18:30:00Z'))
  })

  it('shows what the owner can do now', () => {
    const at = (requestedAt: string, status: 'PENDING' | 'READY' | 'FAILED' | 'DELETED') => ({ id: REQUEST_ID, status, requestedAt })
    expect(studyState(null, now)).toEqual({ kind: 'none' })
    expect(studyState(at('2026-12-14T09:30:00Z', 'PENDING'), now)).toEqual({ kind: 'pending', id: REQUEST_ID })
    // Not answered in 2 hours: given up, not counted.
    expect(studyState(at('2026-12-14T07:30:00Z', 'PENDING'), now)).toEqual({ kind: 'failed', id: REQUEST_ID })
    expect(studyState(at('2026-12-02T09:30:00Z', 'DELETED'), now)).toEqual({ kind: 'used', nextAt: '2026-12-31T18:30:00.000Z' })
    expect(studyState(at('2026-11-20T09:30:00Z', 'DELETED'), now)).toEqual({ kind: 'none' })
    expect(canAskAgain(at('2026-12-02T09:30:00Z', 'READY'), now)).toBe(false)
    expect(canAskAgain(at('2026-11-20T09:30:00Z', 'READY'), now)).toBe(true)
    expect(canAskAgain(at('2026-12-14T09:30:00Z', 'FAILED'), now)).toBe(true)
  })

  it('matches the database rules', () => {
    expect(MIGRATION).toBeTruthy()
    const sql = readFileSync(`supabase/migrations/${MIGRATION}`, 'utf8')
    expect(sql).toContain(`interval '${SYNQORA_STUDY_LIMITS.pendingHours} hours'`)
    expect(sql).toContain(`sales_mode in (${SALES_MODES.map((m) => `'${m}'`).join(', ')})`)
    expect(sql).toContain(`language in (${STUDY_LANGUAGES.map((m) => `'${m}'`).join(', ')})`)
    expect([...STUDY_LANGUAGES].sort()).toEqual([...LANGUAGE_CODES].sort())
    expect(sql).toContain("date_trunc('month', now() at time zone 'Asia/Kolkata')")
    // Owners only read; the server secret guards asking, giving back and saving.
    expect(sql).toMatch(/revoke all on public\.synqora_studies from anon, authenticated;\s*grant select on public\.synqora_studies to authenticated;/)
    for (const fn of ['synqora_study_begin', 'synqora_study_release', 'synqora_study_finish']) {
      const body = sql.slice(sql.indexOf(`function public.${fn}(`))
      expect(body.slice(0, body.indexOf('$$;'))).toContain('publishing_assert_server(p_secret)')
    }
  })
})

describe('asking for a study', () => {
  beforeEach(() => {
    mocks.rpc.mockReset()
    mocks.business = { ...SHOP, id: 'b1', onboarding_completed_at: '2026-12-01T00:00:00Z' }
    mocks.offerings = [{ name: 'Rice' }]
    resetMockSynqora()
    vi.stubEnv('SYNQORA_PROVIDER', 'mock')
    vi.stubEnv('SYNQORA_SHARED_SECRET', SECRET)
    vi.stubEnv('PUBLISHING_SERVER_SECRET', SERVER_SECRET)
    vi.stubEnv('VERCEL_ENV', 'preview')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://dukaansathi.co.in')
  })
  afterEach(() => vi.unstubAllEnvs())

  it('claims the month first, then sends only the intake with the callback address', async () => {
    mocks.rpc.mockResolvedValueOnce({ data: { ok: true, id: REQUEST_ID }, error: null })
    const { startStudy } = await import('@/lib/services/synqora')
    expect(await startStudy('offline')).toEqual({ ok: true, data: { id: REQUEST_ID } })
    expect(mocks.rpc).toHaveBeenCalledWith('synqora_study_begin', { p_secret: SERVER_SECRET, p_sales_mode: 'offline', p_language: 'mr' })
    const { requests } = mockSynqoraCalls()
    expect(requests).toHaveLength(1)
    expect(requests[0].requestId).toBe(REQUEST_ID)
    expect(requests[0].callbackUrl).toBe('https://dukaansathi.co.in/api/synqora/callback')
    expect(Object.keys(requests[0].intake).sort()).toEqual([...INTAKE_KEYS].sort())
  })

  it('gives the claim back when Synqora does not accept the request', async () => {
    mocks.business = { ...mocks.business, description: 'Groceries [mock:fail]' }
    mocks.rpc.mockResolvedValueOnce({ data: { ok: true, id: REQUEST_ID }, error: null }).mockResolvedValueOnce({ data: null, error: null })
    const { startStudy } = await import('@/lib/services/synqora')
    expect(await startStudy('online')).toEqual({ ok: false, error: 'study.error.synqora' })
    expect(mocks.rpc).toHaveBeenLastCalledWith('synqora_study_release', { p_secret: SERVER_SECRET, p_id: REQUEST_ID })
  })

  it('says when this month is used or a study is being made', async () => {
    const { startStudy } = await import('@/lib/services/synqora')
    mocks.rpc.mockResolvedValueOnce({ data: { ok: false, reason: 'month', next_at: '2026-12-31T18:30:00+00:00' }, error: null })
    expect(await startStudy('offline')).toEqual({ ok: false, error: 'study.month.used', nextAt: '2026-12-31T18:30:00+00:00' })
    mocks.rpc.mockResolvedValueOnce({ data: { ok: false, reason: 'pending' }, error: null })
    expect(await startStudy('offline')).toMatchObject({ ok: false, error: 'study.pending.already' })
    expect(mockSynqoraCalls().requests).toHaveLength(0)
  })

  it('asks for the missing details before claiming anything', async () => {
    mocks.business = { ...mocks.business, pincode: '' }
    const { startStudy } = await import('@/lib/services/synqora')
    expect(await startStudy('offline')).toEqual({ ok: false, error: 'study.missing.title', missing: ['pincode'] })
    expect(mocks.rpc).not.toHaveBeenCalled()
  })

  it('is off without Synqora', async () => {
    vi.stubEnv('SYNQORA_SHARED_SECRET', '')
    const { startStudy, studyAvailable } = await import('@/lib/services/synqora')
    expect(studyAvailable()).toBe(false)
    expect(await startStudy('offline')).toEqual({ ok: false, error: 'study.off' })
  })
})

describe('the callback route', () => {
  const post = async (body: string, headers: Record<string, string> = signedHeaders(SECRET, body)) => {
    const { POST } = await import('@/app/api/synqora/callback/route')
    return POST(new Request('https://dukaansathi.co.in/api/synqora/callback', { method: 'POST', body, headers: { 'content-type': 'application/json', ...headers } }))
  }

  beforeEach(() => {
    mocks.rpc.mockReset()
    vi.stubEnv('SYNQORA_SHARED_SECRET', SECRET)
    vi.stubEnv('PUBLISHING_SERVER_SECRET', SERVER_SECRET)
  })
  afterEach(() => vi.unstubAllEnvs())

  it('saves a signed study for a waiting request', async () => {
    mocks.rpc.mockResolvedValueOnce({ data: 'saved', error: null })
    const response = await post(JSON.stringify({ requestId: REQUEST_ID, status: 'ready', study: study() }))
    expect(response.status).toBe(204)
    const [name, args] = mocks.rpc.mock.calls[0]
    expect(name).toBe('synqora_study_finish')
    expect(args).toMatchObject({ p_secret: SERVER_SECRET, p_id: REQUEST_ID, p_status: 'READY' })
    expect(args.p_study.gaps[0].gap).toBe('No WhatsApp orders')
  })

  it('refuses unsigned, old, malformed and too large bodies without touching the database', async () => {
    const body = JSON.stringify({ requestId: REQUEST_ID, status: 'failed' })
    expect((await post(body, {})).status).toBe(401)
    expect((await post(body, signedHeaders(SECRET, body, Date.now() - 10 * 60_000))).status).toBe(401)
    expect((await post(body, signedHeaders('another-secret-0123456789abcdefghijklmn', body))).status).toBe(401)
    expect((await post('not json')).status).toBe(400)
    expect((await post(JSON.stringify({ requestId: 'x', status: 'ready' }))).status).toBe(400)
    expect((await post(JSON.stringify({ requestId: REQUEST_ID, status: 'failed', pad: 'x'.repeat(200_001) }))).status).toBe(413)
    expect(mocks.rpc).not.toHaveBeenCalled()
  })

  it('answers for unknown and already answered requests', async () => {
    const body = JSON.stringify({ requestId: REQUEST_ID, status: 'failed' })
    mocks.rpc.mockResolvedValueOnce({ data: 'unknown', error: null })
    expect((await post(body)).status).toBe(404)
    mocks.rpc.mockResolvedValueOnce({ data: 'not_pending', error: null })
    expect((await post(body)).status).toBe(409)
    expect(mocks.rpc).toHaveBeenLastCalledWith('synqora_study_finish', { p_secret: SERVER_SECRET, p_id: REQUEST_ID, p_status: 'FAILED', p_study: null })
  })

  it('marks a study of another shape as failed, so the owner may ask again', async () => {
    mocks.rpc.mockResolvedValueOnce({ data: 'saved', error: null })
    const response = await post(JSON.stringify({ requestId: REQUEST_ID, status: 'ready', study: { basis: 'guessed' } }))
    expect(response.status).toBe(422)
    expect(mocks.rpc).toHaveBeenCalledWith('synqora_study_finish', { p_secret: SERVER_SECRET, p_id: REQUEST_ID, p_status: 'FAILED', p_study: null })
  })

  it('does not exist while the study is off', async () => {
    vi.stubEnv('SYNQORA_SHARED_SECRET', '')
    const body = JSON.stringify({ requestId: REQUEST_ID, status: 'failed' })
    expect((await post(body)).status).toBe(404)
  })
})

describe('wiring', () => {
  it('opens the callback without a session and the page from My Dukaan (Lite and Pro)', () => {
    expect(PUBLIC_ROUTES).toContain('/api/synqora/callback')
    expect(PUBLIC_ROUTES).not.toContain(STUDY_PATH)
    // Hidden (feature cleanup 2026-12-17): off the menus, its page sends the owner to My Dukaan.
    expect(DASHBOARD_NAV.find((entry) => entry.href === STUDY_PATH)).toBeUndefined()
    expect(hiddenPageTarget(STUDY_PATH)).toBe('/dashboard/my-dukaan')
    expect(liteTabFor(STUDY_PATH)).toBe('/dashboard/my-dukaan')
    expect(readFileSync('components/lite/lite-my-dukaan.tsx', 'utf8')).not.toContain('STUDY_PATH')
    expect(PROFILE_RETURN_TARGETS).toContain('study')
    expect(returnHref('study')).toBe(STUDY_PATH)
    expect(RATE_LIMITS.synqora_study).toBeDefined()
    expect(RATE_LIMITS.synqora_forget).toBeDefined()
  })

  it('has every word in Marathi, Hindi and English', () => {
    const keys = Object.keys(en).filter((key) => key === 'nav.study' || key.startsWith('study.'))
    expect(keys.length).toBeGreaterThan(60)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], key).toBeTruthy()
      expect(hi[key as keyof typeof hi], key).toBeTruthy()
    }
    expect(mr['study.off']).toContain('लवकरच')
    // The consent screen names everything that is never sent.
    for (const words of [en['study.consent.never'], mr['study.consent.never'], hi['study.consent.never']]) expect(words).toContain('UPI')
  })

  it('keeps vendors and secrets out of the browser', () => {
    const panel = readFileSync('components/study/study-panels.tsx', 'utf8')
    expect(panel.startsWith("'use client'")).toBe(true)
    expect(panel).not.toMatch(/^import (?!type )[^\n]*from '@\/lib\/i18n'$|lib\/i18n\/messages|services\/synqora|lib\/synqora\/signature/m)
    const env = readFileSync('.env.example', 'utf8')
    expect(env).toContain('SYNQORA_URL=')
    expect(env).toContain('SYNQORA_SHARED_SECRET=')
    expect(env).not.toContain('NEXT_PUBLIC_SYNQORA')
    for (const file of ['lib/services/synqora.ts', 'services/synqora/provider.ts', 'services/synqora/providers/http.ts', 'app/api/synqora/callback/route.ts']) {
      const code = readFileSync(file, 'utf8')
      // No log call passes the intake, the body, the study or a secret as a value.
      expect(code, file).not.toMatch(/log\.[a-z]+\([^)]*,\s*(intake|built|body|json|study|envelope|secret|request)\b/)
    }
  })

  it('tells owners in the privacy policy and documents the contract', () => {
    const privacy = readFileSync('app/privacy/page.tsx', 'utf8')
    expect(privacy).toContain('Synqora')
    expect(existsSync('docs/SYNQORA_STUDY_API.md')).toBe(true)
  })

  it('opens source links safely', () => {
    const view = readFileSync('components/study/study-view.tsx', 'utf8')
    expect(view).toContain('rel="noopener noreferrer nofollow"')
    expect(view).toContain("url.protocol === 'https:'")
  })
})
