import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearDrafts, DRAFT_PREFIX, draftKey, parseStored, readStored, removeStored, writeStored } from '@/lib/drafts/store'
import { ERROR_WORDS_EN } from '@/lib/i18n/error-words'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { browserOffline, trySend } from '@/lib/net/online'

/*
 * Competitor features stage 15: "Net गेलं तरी लिहिलेलं जपणं". Words in Create, the review reply box and the profile
 * description are kept in the owner's own browser while they type (per shop), come back after a reload, and are
 * removed after a successful send or on log out. With no net nothing is sent (no credit is used) and the screen says so.
 * Nothing new goes to the server.
 */

const read = (path: string) => readFileSync(path, 'utf8')
const NEW_KEYS = ['errors.offline', 'offline.bar', 'offline.back', 'offline.notSent', 'draft.keptOffline', 'draft.restored', 'draft.clear'] as const

class MemoryStorage {
  private items = new Map<string, string>()
  get length() {
    return this.items.size
  }
  key(i: number) {
    return [...this.items.keys()][i] ?? null
  }
  getItem(key: string) {
    return this.items.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.items.set(key, value)
  }
  removeItem(key: string) {
    this.items.delete(key)
  }
}

function fakeWindow() {
  const local = new MemoryStorage()
  const session = new MemoryStorage()
  vi.stubGlobal('window', { localStorage: local, sessionStorage: session, dispatchEvent: () => true, addEventListener() {}, removeEventListener() {} })
  return { local, session }
}

describe('stage 15 words', () => {
  it('every new word is in English, Marathi and Hindi, and not left in English', () => {
    for (const key of NEW_KEYS) {
      for (const lang of [en, mr, hi] as Record<string, string>[]) expect(lang[key], key).toBeTruthy()
      expect(mr[key], key).not.toBe(en[key])
      expect(hi[key], key).not.toBe(en[key])
    }
  })
  it('the Marathi words are the approved ones', () => {
    expect(mr['offline.bar']).toBe('आत्ता नेट नाही. नेट येईपर्यंत काहीही पाठवता येणार नाही.')
    expect(mr['offline.notSent']).toBe('नेट नाही, म्हणून काहीही पाठवलं नाही. सगळं इथेच आहे: नेट आलं की पुन्हा दाबा.')
    expect(mr['draft.restored']).toBe('मागच्या वेळी या फोनवर लिहिलेलं परत आणलं.')
  })
  it('the error page can say "no internet" outside the language provider too', () => {
    expect(ERROR_WORDS_EN['errors.offline']).toBe(en['errors.offline'])
  })
})

describe('stage 15 browser store', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keys are per box and per shop, under one prefix', () => {
    expect(draftKey('create', 'shop-1')).toBe(`${DRAFT_PREFIX}create:shop-1`)
    expect(draftKey('create', 'shop-1')).not.toBe(draftKey('create', 'shop-2'))
    expect(draftKey('review', 'shop-1')).not.toBe(draftKey('create', 'shop-1'))
  })

  it('writes, reads and removes in the chosen area (session for the review box)', () => {
    const { local, session } = fakeWindow()
    writeStored('a', 'local words')
    writeStored('b', 'session words', 'session')
    expect(parseStored<string>(readStored('a'))).toBe('local words')
    expect(readStored('b')).toBeNull()
    expect(parseStored<string>(readStored('b', 'session'))).toBe('session words')
    expect(local.length).toBe(1)
    expect(session.length).toBe(1)
    removeStored('b', 'session')
    expect(session.length).toBe(0)
  })

  it("log out removes every draft and the customer pages' words and ticks, in both areas, and nothing else", () => {
    const { local, session } = fakeWindow()
    writeStored(draftKey('create', 's'), 'x')
    writeStored(draftKey('description', 's'), 'y')
    writeStored(draftKey('review', 's'), 'z', 'session')
    writeStored('ds-offer-draft', 'offer')
    writeStored('ds-offer-sent', { key: 'k', ids: ['c1'] })
    writeStored('ds-fest-offer-diwali', '10% off')
    writeStored('ds-fest-offer-sent', { key: 'k', ids: ['c1'] })
    writeStored('ds-bday-sent', { key: 'k', ids: ['c1'] })
    local.setItem('ds_fonts', '1')
    clearDrafts()
    expect(local.length).toBe(1)
    expect(local.getItem('ds_fonts')).toBe('1')
    expect(session.length).toBe(0)
  })

  it('never throws when the browser blocks storage', () => {
    vi.stubGlobal('window', {
      get localStorage(): Storage {
        throw new Error('blocked')
      },
      get sessionStorage(): Storage {
        throw new Error('blocked')
      },
      dispatchEvent: () => true,
    })
    expect(() => writeStored('a', 'b')).not.toThrow()
    expect(readStored('a')).toBeNull()
    expect(() => removeStored('a')).not.toThrow()
    expect(() => clearDrafts()).not.toThrow()
  })
})

describe('stage 15 sending without a net', () => {
  beforeEach(() => vi.unstubAllGlobals())
  afterEach(() => vi.unstubAllGlobals())

  it('with no net it does not call the action at all', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    const action = vi.fn(async () => ({ ok: true }))
    expect(browserOffline()).toBe(true)
    await expect(trySend(action)).resolves.toEqual({ sent: false, offline: true })
    expect(action).not.toHaveBeenCalled()
  })

  it('a call that fails does not throw to the error page', async () => {
    vi.stubGlobal('navigator', { onLine: true })
    await expect(
      trySend(async () => {
        throw new TypeError('Failed to fetch')
      }),
    ).resolves.toEqual({ sent: false, offline: false })
  })

  it("an answered call passes the action's own answer through", async () => {
    vi.stubGlobal('navigator', { onLine: true })
    await expect(trySend(async () => ({ ok: false, error: 'x' }))).resolves.toEqual({ sent: true, value: { ok: false, error: 'x' } })
  })
})

describe('stage 15 screens', () => {
  const composer = read('components/dashboard/composer.tsx')
  const review = read('components/review-reply/review-reply-form.tsx')
  const description = read('components/profile/description-step.tsx')
  const stepSave = read('components/profile/use-step-save.ts')
  const nav = read('components/layout/dashboard-nav.tsx')

  it('Create keeps its words per shop, lets an idea from Home win, sends only through trySend and forgets after a draft is made', () => {
    expect(composer).toContain("useDraft(draftKey('create', draftScope), { initial: initialBrief, preferInitial: true })")
    expect(composer).toContain('await trySend(() =>')
    expect(composer).toContain("outcome.offline ? 'offline.notSent' : 'errors.generic'")
    expect(composer).toContain('draft.clear()')
    expect(read('app/dashboard/create/page.tsx')).toContain('draftScope={business.id}')
  })

  it('the review box is kept only for the open tab; the name and the reply are not kept', () => {
    expect(review).toContain("useDraft(draftKey('review', draftScope), { area: 'session' })")
    expect(review.match(/useDraft\(/g)).toHaveLength(1)
    expect(review).toContain('draft.forget()')
    expect(review).toContain('await trySend(() => writeReviewReplyAction(')
  })

  it('the profile description is kept until the step is saved; every profile step survives a dropped net', () => {
    expect(description).toContain("useDraft(draftKey('description', draftScope), { initial })")
    expect(description).toContain('if (result.ok) draft.forget()')
    expect(description).toContain('await trySend(() => polishDescriptionAction(')
    expect(stepSave).toContain('await trySend(action)')
  })

  it('log out removes the kept words; the bar and the note are on the screens', () => {
    expect(nav).toContain('onSubmit={() => clearDrafts()}')
    expect(read('app/dashboard/layout.tsx')).toContain('<OfflineBar />')
    expect(read('app/profile/layout.tsx')).toContain('<OfflineBar />')
    for (const file of [composer, review, description]) expect(file).toContain('<DraftNote')
  })
})
