'use client'

import { MUSIC_CACHE, MUSIC_CACHE_PREFIX, MUSIC_TRACKS, musicUrl, type MusicTrackId } from '@/lib/config/music'

/*
 * The background music kept on the owner's phone (Cache Storage). A track is downloaded once from DukaanSathi's own
 * site (public/music/) the first time it is played or chosen, or all at once, and read from the phone after that,
 * also without internet. No outside service is contacted.
 */

const hasCache = () => typeof caches !== 'undefined'

async function openCache(): Promise<Cache | null> {
  if (!hasCache()) return null
  try {
    return await caches.open(MUSIC_CACHE)
  } catch {
    return null
  }
}

/** Removes copies kept for an older version of the tracks. */
export async function dropOldMusic(): Promise<void> {
  if (!hasCache()) return
  const names = await caches.keys().catch(() => [] as string[])
  await Promise.all(names.filter((n) => n.startsWith(MUSIC_CACHE_PREFIX) && n !== MUSIC_CACHE).map((n) => caches.delete(n).catch(() => false)))
}

/** The tracks already on this phone. */
export async function savedTracks(): Promise<Set<MusicTrackId>> {
  const cache = await openCache()
  const saved = new Set<MusicTrackId>()
  if (!cache) return saved
  await Promise.all(
    MUSIC_TRACKS.map(async (t) => {
      if (await cache.match(musicUrl(t.id))) saved.add(t.id)
    }),
  )
  return saved
}

export class MusicLoadError extends Error {
  constructor() {
    super('music')
    this.name = 'MusicLoadError'
  }
}

/** A track's file: from the phone if it is there, else downloaded once and kept. Throws MusicLoadError. */
export async function loadTrack(id: MusicTrackId, signal?: AbortSignal): Promise<ArrayBuffer> {
  const url = musicUrl(id)
  const cache = await openCache()
  const kept = cache ? await cache.match(url).catch(() => undefined) : undefined
  if (kept) return kept.arrayBuffer()
  const response = await fetch(url, { signal }).catch(() => null)
  if (!response?.ok) throw new MusicLoadError()
  if (cache) await cache.put(url, response.clone()).catch(() => undefined)
  return response.arrayBuffer()
}

/** Keeps every track on the phone; reports how many are done. Throws MusicLoadError if one cannot be downloaded. */
export async function saveAllTracks(onProgress: (done: number, total: number) => void, signal?: AbortSignal): Promise<void> {
  const saved = await savedTracks()
  let done = saved.size
  onProgress(done, MUSIC_TRACKS.length)
  for (const track of MUSIC_TRACKS) {
    if (saved.has(track.id)) continue
    if (signal?.aborted) return
    await loadTrack(track.id, signal)
    done++
    onProgress(done, MUSIC_TRACKS.length)
  }
}

/** Frees the space the tracks take on the phone. */
export async function removeAllTracks(): Promise<void> {
  if (hasCache()) await caches.delete(MUSIC_CACHE).catch(() => false)
}

/** The voiceover from its signed URL, mono, at `sampleRate` (for listening to the mix before making the video). */
export async function decodeVoice(url: string, sampleRate: number): Promise<Float32Array> {
  const response = await fetch(url).catch(() => null)
  if (!response?.ok) throw new MusicLoadError()
  const context = new OfflineAudioContext(1, 1, sampleRate)
  const buffer = await context.decodeAudioData(await response.arrayBuffer()).catch(() => {
    throw new MusicLoadError()
  })
  if (buffer.numberOfChannels === 1) return buffer.getChannelData(0)
  const out = new Float32Array(buffer.length)
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < out.length; i++) out[i] += data[i] / buffer.numberOfChannels
  }
  return out
}

/** Decodes a track's file into its channels at `sampleRate` (stereo when the file is stereo). */
export async function decodeTrack(bytes: ArrayBuffer, sampleRate: number): Promise<Float32Array[]> {
  const context = new OfflineAudioContext(2, 1, sampleRate)
  const buffer = await context.decodeAudioData(bytes.slice(0)).catch(() => {
    throw new MusicLoadError()
  })
  const channels: Float32Array[] = []
  for (let c = 0; c < Math.min(2, buffer.numberOfChannels); c++) channels.push(buffer.getChannelData(c))
  return channels
}
