import { describe, expect, it } from 'vitest'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { clipTime, graphemes, sceneBackgrounds, TYPING, typedCount, typedPerLine } from '@/lib/media/reel-timeline'
import { defaultScheduleOn } from '@/lib/utils/datetime'

/* Owner's UX round (2026-12-04): typed reel text, shop photos behind empty scenes, scheduling from a calendar day. */

describe('reel text typed letter by letter', () => {
  it('keeps Marathi letters with their marks together', () => {
    expect(graphemes('काजू')).toEqual(['का', 'जू'])
    expect(graphemes('Sale!')).toHaveLength(5)
  })

  it('starts after a moment, types at least 16 letters a second and is done by 55 % of the scene', () => {
    expect(typedCount(40, 0, 4)).toBe(0)
    expect(typedCount(40, TYPING.startDelay + 0.5, 4)).toBeGreaterThanOrEqual(8)
    // Long text in a short scene speeds up so it is complete in time.
    expect(typedCount(60, 4 * TYPING.maxShare, 4)).toBe(60)
    expect(typedCount(60, 4, 4)).toBe(60)
    expect(typedCount(0, 2, 4)).toBe(0)
  })

  it('fills lines in order', () => {
    expect(typedPerLine(['abc', 'de'], 0)).toEqual([0, 0])
    expect(typedPerLine(['abc', 'de'], 4)).toEqual([3, 1])
    expect(typedPerLine(['abc', 'de'], 99)).toEqual([3, 2])
  })
})

describe('shop photos behind scenes without a picture', () => {
  it('keeps chosen pictures and fills the rest with shop photos in turn', () => {
    const scenes = [{ asset_id: null }, { asset_id: 'own' }, { asset_id: null }, { asset_id: null }]
    expect(sceneBackgrounds(scenes, ['p1', 'p2'])).toEqual(['p1', 'own', 'p2', 'p1'])
    expect(sceneBackgrounds(scenes, [])).toEqual([null, 'own', null, null])
    // The reel's AI video (Premium) goes behind every scene without its own picture, instead of the shop photos.
    expect(sceneBackgrounds(scenes, ['p1', 'p2'], 'clip')).toEqual(['clip', 'own', 'clip', 'clip'])
    // It runs through the whole reel; an older per-scene clip starts with its scene.
    expect(clipTime(9.5, 8, true)).toBe(9.5)
    expect(clipTime(9.5, 8, false)).toBe(1.5)
  })
})

describe('scheduling from a calendar day (IST)', () => {
  const now = new Date('2026-12-04T03:30:00Z') // 09:00 IST

  it('defaults to 10:00 on a later day and later today; refuses past or invalid days', () => {
    expect(defaultScheduleOn('2026-12-10', now)).toBe('2026-12-10T10:00')
    expect(defaultScheduleOn('2026-12-04', now)).toBe('2026-12-04T10:00')
    // 14:05 IST: at least 30 minutes ahead, on a quarter hour.
    expect(defaultScheduleOn('2026-12-04', new Date('2026-12-04T08:35:00Z'))).toBe('2026-12-04T14:45')
    expect(defaultScheduleOn('2026-12-03', now)).toBeNull()
    expect(defaultScheduleOn('2026-02-31', now)).toBeNull()
    expect(defaultScheduleOn('next-week', now)).toBeNull()
  })

  it('every new text exists in Marathi and Hindi', () => {
    const keys = Object.keys(en).filter((k) => /^calendar\.(scheduleOnDay|pickPost|readyPosts|choose|noReadyPosts|makeOne|draftsHint|back|notice)$|^reel\.shopPhotos/.test(k))
    expect(keys).toHaveLength(12)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], key).toBeTruthy()
      expect(hi[key as keyof typeof hi], key).toBeTruthy()
    }
  })
})
