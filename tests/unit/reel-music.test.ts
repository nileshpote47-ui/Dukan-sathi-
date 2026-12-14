import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REEL_DURATION } from '@/lib/config/media'
import { MUSIC_DEFAULTS, MUSIC_MIX, MUSIC_MOODS, MUSIC_TRACKS, MUSIC_VERSION, musicUrl } from '@/lib/config/music'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { NO_MUSIC, parseMusicChoice, serializeMusicChoice } from '@/lib/media/music-choice'
import { duckingCurve, fitMusic, mixReelAudio, musicGain } from '@/lib/media/music-mix'

const RATE = 8000
const tone = (seconds: number, amplitude = 0.5, hz = 220) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => amplitude * Math.sin((2 * Math.PI * hz * i) / RATE))
const rms = (a: Float32Array, from: number, to: number) => {
  let sum = 0
  for (let i = from; i < to; i++) sum += a[i] * a[i]
  return Math.sqrt(sum / (to - from))
}

describe('background music tracks (bundled, original)', () => {
  it('every track file is in public/music with its listed size, and is longer than the longest reel', () => {
    const ids = MUSIC_TRACKS.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const track of MUSIC_TRACKS) {
      expect(musicUrl(track.id)).toBe(`/music/${track.id}.${MUSIC_VERSION}.mp3`)
      const file = join(process.cwd(), 'public', musicUrl(track.id))
      expect(statSync(file).size).toBe(track.bytes)
      // An MP3 file (frame sync at the start; written without an ID3 tag).
      const head = readFileSync(file).subarray(0, 2)
      expect(head[0]).toBe(0xff)
      expect(head[1] & 0xe0).toBe(0xe0)
      expect(track.seconds).toBeGreaterThan(REEL_DURATION.max)
      expect(MUSIC_MOODS).toContain(track.mood)
    }
  })

  it('the licence names every track, and every track has a name and a hint in English, Marathi and Hindi', () => {
    const licence = readFileSync(join(process.cwd(), 'public', 'music', 'LICENSE.md'), 'utf8')
    for (const track of MUSIC_TRACKS) {
      expect(licence).toContain(`${track.id}.${MUSIC_VERSION}.mp3`)
      for (const dict of [en, mr, hi] as Record<string, string>[]) {
        expect(dict[`music.track.${track.id}`]).toBeTruthy()
        expect(dict[`music.hint.${track.id}`]).toBeTruthy()
      }
    }
    for (const mood of MUSIC_MOODS) expect(`music.mood.${mood}` in en).toBe(true)
  })
})

describe('mixing the voice and the music', () => {
  it('without music the voice is left exactly as it is (mono), padded or cut to the reel', () => {
    const voice = tone(1)
    const [out, extra] = mixReelAudio({ voice, music: null, frames: RATE * 2, sampleRate: RATE, volume: 60, duck: true })
    expect(extra).toBeUndefined()
    expect(out.length).toBe(RATE * 2)
    expect(Array.from(out.subarray(0, voice.length))).toEqual(Array.from(voice))
    expect(rms(out, RATE, RATE * 2)).toBe(0)
    expect(mixReelAudio({ voice, music: null, frames: RATE / 2, sampleRate: RATE, volume: 60, duck: true })[0].length).toBe(RATE / 2)
  })

  it('the level follows the slider: silent at 0, the most at 100', () => {
    expect(musicGain(0)).toBe(0)
    expect(musicGain(100)).toBeCloseTo(MUSIC_MIX.maxGain)
    expect(musicGain(MUSIC_DEFAULTS.volume)).toBeGreaterThan(musicGain(30))
    expect(musicGain(200)).toBeCloseTo(MUSIC_MIX.maxGain)
  })

  it('fades in and out, gives stereo music, and never goes past full scale', () => {
    const music = [tone(10, 1, 300), tone(10, 1, 330)]
    const voice = tone(4, 0.9, 200)
    const [l, r] = mixReelAudio({ voice, music, frames: RATE * 8, sampleRate: RATE, volume: 100, duck: false })
    expect(l[0]).toBeCloseTo(voice[0])
    expect(Math.abs(l[l.length - 1])).toBeLessThan(1e-3)
    expect(r).toBeDefined()
    expect(Array.from(l.subarray(RATE * 5, RATE * 5 + 50))).not.toEqual(Array.from(r.subarray(RATE * 5, RATE * 5 + 50)))
    for (let i = 0; i < l.length; i++) expect(Math.max(Math.abs(l[i]), Math.abs(r[i]))).toBeLessThanOrEqual(1)
  })

  it('lowers the music while the voice speaks and brings it back in the pauses', () => {
    // Voice: speaks 1-3 s, silent 3-6 s, speaks 6-7 s.
    const voice = new Float32Array(RATE * 8)
    voice.set(tone(2, 0.4, 180), RATE)
    voice.set(tone(1, 0.4, 180), RATE * 6)
    const curve = duckingCurve(voice, voice.length, RATE)
    expect(curve[Math.round(RATE * 0.5)]).toBeCloseTo(1, 2)
    expect(curve[Math.round(RATE * 2)]).toBeCloseTo(MUSIC_MIX.duckGain, 2)
    expect(curve[Math.round(RATE * 4.8)]).toBeGreaterThan(0.95)
    expect(curve[Math.round(RATE * 6.5)]).toBeCloseTo(MUSIC_MIX.duckGain, 2)
    // Already down when the first word starts (looks ahead).
    expect(curve[RATE]).toBeLessThan(0.8)

    const music = [Float32Array.from({ length: RATE * 8 }, () => 0.5)]
    const ducked = mixReelAudio({ voice, music, frames: RATE * 8, sampleRate: RATE, volume: 100, duck: true })[0]
    const steady = mixReelAudio({ voice, music, frames: RATE * 8, sampleRate: RATE, volume: 100, duck: false })[0]
    const musicOnly = (mixed: Float32Array, at: number) => mixed[Math.round(at * RATE)] - voice[Math.round(at * RATE)]
    expect(musicOnly(ducked, 2) / musicOnly(steady, 2)).toBeCloseTo(MUSIC_MIX.duckGain, 1)
    expect(musicOnly(ducked, 5) / musicOnly(steady, 5)).toBeGreaterThan(0.95)
  })

  it('repeats a short track with a smooth cross-fade', () => {
    const flat = Float32Array.from({ length: RATE * 3 }, () => 0.5)
    const fitted = fitMusic(flat, RATE * 10, RATE)
    expect(fitted.length).toBe(RATE * 10)
    for (let i = 0; i < fitted.length; i += 97) expect(fitted[i]).toBeCloseTo(0.5, 5)
    expect(fitMusic(flat, RATE, RATE).length).toBe(RATE)
  })
})

describe('the reel page', () => {
  it('shows the music as a folded card under the scenes, like the voice', () => {
    const page = readFileSync(join(process.cwd(), 'app/dashboard/content/[id]/storyboard/page.tsx'), 'utf8')
    expect(page).toMatch(/<FoldCard[^>]*?testId="music-fold"[\s\S]*?<MusicPanel\s+bare/)
    for (const dict of [en, mr, hi] as Record<string, string>[]) for (const key of ['reel.fold.musicOn', 'reel.fold.musicOff']) expect(dict[key]).toBeTruthy()
  })
})

describe("the owner's music choice (kept on the phone)", () => {
  it('reads back what was saved, and falls back to no music for anything unknown', () => {
    const choice = { trackId: 'diwali-roshni' as const, volume: 75, duck: false }
    expect(parseMusicChoice(serializeMusicChoice(choice))).toEqual(choice)
    expect(parseMusicChoice(null)).toEqual(NO_MUSIC)
    expect(parseMusicChoice('not json')).toEqual(NO_MUSIC)
    expect(parseMusicChoice(JSON.stringify({ trackId: 'some-hit-song', volume: 60, duck: true })).trackId).toBeNull()
    expect(parseMusicChoice(JSON.stringify({ trackId: 'chai-lofi', volume: 999 })).volume).toBe(100)
    expect(parseMusicChoice(JSON.stringify({ trackId: 'chai-lofi', volume: 1 })).volume).toBe(10)
    expect(parseMusicChoice(JSON.stringify({ trackId: 'chai-lofi', volume: 63 })).volume).toBe(65)
  })
})
