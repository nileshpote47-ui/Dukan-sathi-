import { MUSIC_DEFAULTS, MUSIC_VOLUME, getMusicTrack, type MusicTrackId } from '@/lib/config/music'

/*
 * The owner's music choice for one reel: which track, how loud, and whether it goes down under the voice. Kept only
 * on the owner's phone (localStorage, per reel), because the music is mixed in on the phone when the video is made;
 * nothing about it is sent to the server.
 */

export interface MusicChoice {
  trackId: MusicTrackId | null
  /** Percent (MUSIC_VOLUME). */
  volume: number
  duck: boolean
}

export const NO_MUSIC: MusicChoice = { trackId: null, volume: MUSIC_DEFAULTS.volume, duck: MUSIC_DEFAULTS.duck }

export function musicChoiceKey(contentId: string): string {
  return `ds.reelMusic.${contentId}`
}

/** Reads a stored choice; anything unknown or broken falls back to "no music" with the default level. */
export function parseMusicChoice(raw: string | null): MusicChoice {
  if (!raw) return NO_MUSIC
  try {
    const value = JSON.parse(raw) as Partial<Record<keyof MusicChoice, unknown>>
    const track = typeof value.trackId === 'string' ? getMusicTrack(value.trackId) : undefined
    const volume = typeof value.volume === 'number' && Number.isFinite(value.volume) ? value.volume : MUSIC_DEFAULTS.volume
    return {
      trackId: (track?.id as MusicTrackId | undefined) ?? null,
      volume: Math.min(MUSIC_VOLUME.max, Math.max(MUSIC_VOLUME.min, Math.round(volume / MUSIC_VOLUME.step) * MUSIC_VOLUME.step)),
      duck: typeof value.duck === 'boolean' ? value.duck : MUSIC_DEFAULTS.duck,
    }
  } catch {
    return NO_MUSIC
  }
}

export function serializeMusicChoice(choice: MusicChoice): string {
  return JSON.stringify({ trackId: choice.trackId, volume: choice.volume, duck: choice.duck })
}
