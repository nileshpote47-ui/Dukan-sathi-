/*
 * Background music for reels (owner's request, 2026-12-14). Twelve original tracks made for DukaanSathi from code
 * (scripts/music/: no recordings, samples or melodies from anyone else; licence in public/music/LICENSE.md), shipped
 * with the app as static files. The owner's phone keeps a copy after the first download (Cache Storage,
 * lib/media/music-library.ts), so music needs no AI, no outside service and no credits, and plays without internet.
 * The track is mixed under the voiceover in the owner's browser when the reel video is made (lib/media/music-mix.ts).
 */

export const MUSIC_MOODS = ['festive', 'energetic', 'modern', 'calm'] as const
export type MusicMood = (typeof MUSIC_MOODS)[number]

export interface MusicTrack {
  id: string
  mood: MusicMood
  /** Length of the file (s). Tracks are longer than the longest reel (60 s); shorter reels fade out early. */
  seconds: number
  /** File size (bytes), shown before a download. */
  bytes: number
  bpm: number
}

/** Part of every file name: a new version of a track gets a new name, so phones never keep an old copy by mistake. */
export const MUSIC_VERSION = 'v1'

export const MUSIC_TRACKS = [
  { id: 'utsav-dhol', mood: 'festive', seconds: 65.4, bytes: 1_046_150, bpm: 102 },
  { id: 'diwali-roshni', mood: 'festive', seconds: 65.8, bytes: 1_053_674, bpm: 90 },
  { id: 'shubh-mangal', mood: 'festive', seconds: 66.7, bytes: 1_067_884, bpm: 74 },
  { id: 'hirva-shivar', mood: 'festive', seconds: 66.0, bytes: 1_056_181, bpm: 116 },
  { id: 'sale-dhamaka', mood: 'energetic', seconds: 64.7, bytes: 1_035_701, bpm: 126 },
  { id: 'bazaar-beat', mood: 'energetic', seconds: 64.9, bytes: 1_038_627, bpm: 118 },
  { id: 'mast-dhamal', mood: 'energetic', seconds: 63.8, bytes: 1_020_655, bpm: 124 },
  { id: 'boutique-groove', mood: 'modern', seconds: 64.8, bytes: 1_036_955, bpm: 122 },
  { id: 'smart-shop', mood: 'modern', seconds: 66.1, bytes: 1_058_271, bpm: 112 },
  { id: 'chai-lofi', mood: 'modern', seconds: 64.8, bytes: 1_037_791, bpm: 80 },
  { id: 'bhakti-shanti', mood: 'calm', seconds: 63.7, bytes: 1_018_983, bpm: 66 },
  { id: 'sakal-acoustic', mood: 'calm', seconds: 64.3, bytes: 1_029_850, bpm: 96 },
] as const satisfies readonly MusicTrack[]

export type MusicTrackId = (typeof MUSIC_TRACKS)[number]['id']

export const MUSIC_TRACK_IDS: readonly MusicTrackId[] = MUSIC_TRACKS.map((t) => t.id)

export function getMusicTrack(id: string | null | undefined): MusicTrack | undefined {
  return MUSIC_TRACKS.find((t) => t.id === id)
}

/** Same-origin path of a track's file (public/music/). */
export function musicUrl(id: MusicTrackId): string {
  return `/music/${id}.${MUSIC_VERSION}.mp3`
}

/** All tracks together (bytes), shown on the "keep all on this phone" button. */
export const MUSIC_TOTAL_BYTES = MUSIC_TRACKS.reduce((total, t) => total + t.bytes, 0)

/** Cache Storage name on the owner's phone; older versions' caches are removed. */
export const MUSIC_CACHE = `dukaansathi-music-${MUSIC_VERSION}`
export const MUSIC_CACHE_PREFIX = 'dukaansathi-music-'

/** The owner's starting choice for a reel's music level (percent) and lowering it while the voice speaks. */
export const MUSIC_DEFAULTS = { volume: 60, duck: true } as const
export const MUSIC_VOLUME = { min: 10, max: 100, step: 5 } as const

/**
 * Mixing (lib/media/music-mix.ts). Tracks are mastered loud (about -15 LUFS), so even at 100 % the music stays
 * under a normal voice; while the voice speaks the music drops to `duckGain` of its level (about -10 dB) and comes
 * back between sentences.
 */
export const MUSIC_MIX = {
  /** Gain of the music at 100 %. */
  maxGain: 0.62,
  /** Music level while the voice speaks (fraction of its level). */
  duckGain: 0.3,
  /** Smoothing of the ducking: how fast it goes down and comes back (s). */
  duckAttackSeconds: 0.06,
  duckReleaseSeconds: 0.45,
  /** Keep the music down this long after a word, so it does not pump between words (s). */
  duckHoldSeconds: 0.25,
  /** The voice counts as speaking above this level below its loudest moment (dB). */
  voiceRangeDb: 32,
  fadeInSeconds: 0.35,
  fadeOutSeconds: 2,
  /** When a reel is longer than the track, the track repeats with this cross-fade (s). */
  loopCrossfadeSeconds: 1.5,
  /** Peaks above this are rounded off softly (never clipped). */
  limit: 0.92,
} as const
