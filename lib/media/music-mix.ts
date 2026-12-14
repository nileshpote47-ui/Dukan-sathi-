import { MUSIC_MIX, MUSIC_VOLUME } from '@/lib/config/music'

/*
 * Mixes the reel's voiceover with its background music (owner's request, 2026-12-14). Pure: works on sample arrays,
 * used by the reel renderer (lib/media/reel-render.ts) and by the "listen with the voice" button, so what the owner
 * hears is what the video gets. The music fades in and out, repeats with a cross-fade if the reel is longer than
 * the track, and (if the owner leaves it on) goes down while the voice speaks.
 */

export interface MusicMixInput {
  /** The voiceover, mono, at `sampleRate` (null = no voice). */
  voice: Float32Array | null
  /** The track's channels (1 or 2), at `sampleRate` (null = no music). */
  music: Float32Array[] | null
  /** Length of the result (samples). */
  frames: number
  sampleRate: number
  /** Music level chosen by the owner (percent, MUSIC_VOLUME). */
  volume: number
  /** Lower the music while the voice speaks. */
  duck: boolean
}

/** Linear music gain for a level in percent (a gentle curve, so the low end of the slider is usable). */
export function musicGain(volume: number): number {
  const v = Math.min(MUSIC_VOLUME.max, Math.max(0, volume)) / 100
  return MUSIC_MIX.maxGain * v ** 1.6
}

/**
 * The music's gain over time while ducking: 1 where the voice is silent, MUSIC_MIX.duckGain while it speaks, with
 * smooth changes. One value per sample of `frames`.
 */
export function duckingCurve(voice: Float32Array, frames: number, sampleRate: number): Float32Array {
  const hop = Math.max(1, Math.round(sampleRate * 0.01))
  const blocks = Math.ceil(frames / hop)
  const level = new Float32Array(blocks)
  let loudest = 0
  for (let b = 0; b < blocks; b++) {
    let sum = 0
    let count = 0
    const end = Math.min(voice.length, (b + 1) * hop)
    for (let i = b * hop; i < end; i++) {
      sum += voice[i] * voice[i]
      count++
    }
    level[b] = count ? Math.sqrt(sum / count) : 0
    if (level[b] > loudest) loudest = level[b]
  }
  const out = new Float32Array(frames).fill(1)
  if (loudest <= 1e-4) return out
  const threshold = Math.max(loudest * 10 ** (-MUSIC_MIX.voiceRangeDb / 20), 10 ** (-50 / 20))
  const holdBlocks = Math.round(MUSIC_MIX.duckHoldSeconds / 0.01)
  const target = new Float32Array(blocks)
  let held = -Infinity
  for (let b = 0; b < blocks; b++) {
    if (level[b] > threshold) held = b
    target[b] = b - held <= holdBlocks ? MUSIC_MIX.duckGain : 1
  }
  // Look a little ahead so the music is already down when the first word starts.
  const lead = Math.round(MUSIC_MIX.duckAttackSeconds / 0.01)
  for (let b = 0; b < blocks; b++) {
    for (let k = 1; k <= lead && b + k < blocks; k++) {
      if (target[b + k] < target[b]) {
        target[b] = target[b + k]
        break
      }
    }
  }
  // One-pole smoothing per block, then linear between blocks.
  const down = 1 - Math.exp(-0.01 / MUSIC_MIX.duckAttackSeconds)
  const up = 1 - Math.exp(-0.01 / MUSIC_MIX.duckReleaseSeconds)
  const smooth = new Float32Array(blocks + 1)
  let g = target[0] ?? 1
  for (let b = 0; b < blocks; b++) {
    g += (target[b] - g) * (target[b] < g ? down : up)
    smooth[b] = g
  }
  smooth[blocks] = g
  for (let i = 0; i < frames; i++) {
    const at = i / hop
    const b = Math.floor(at)
    const f = at - b
    out[i] = smooth[b] + (smooth[Math.min(blocks, b + 1)] - smooth[b]) * f
  }
  return out
}

/** The music made exactly `frames` long: cut, or repeated with a cross-fade. */
export function fitMusic(channel: Float32Array, frames: number, sampleRate: number): Float32Array {
  const out = new Float32Array(frames)
  if (!channel.length) return out
  if (channel.length >= frames) {
    out.set(channel.subarray(0, frames))
    return out
  }
  const fade = Math.min(Math.round(MUSIC_MIX.loopCrossfadeSeconds * sampleRate), Math.floor(channel.length / 3))
  const step = channel.length - fade
  for (let start = 0; start < frames; start += step) {
    const another = start + step < frames
    for (let i = 0; i < channel.length && start + i < frames; i++) {
      let w = 1
      if (start > 0 && i < fade) w = i / fade
      if (another && i >= step) w *= 1 - (i - step) / fade
      out[start + i] += channel[i] * w
    }
  }
  return out
}

function softLimit(x: number): number {
  const knee = MUSIC_MIX.limit
  const a = Math.abs(x)
  if (a <= knee) return x
  return Math.sign(x) * (knee + (1 - knee) * Math.tanh((a - knee) / (1 - knee)))
}

/**
 * The reel's sound: the voice as it is, plus the music under it. Returns the channels to encode: the voice alone
 * (mono, unchanged) without music, else stereo (the voice in the middle, the music in stereo).
 */
export function mixReelAudio(input: MusicMixInput): Float32Array[] {
  const { voice, music, frames, sampleRate } = input
  if (!music?.length) {
    const out = new Float32Array(frames)
    if (voice) out.set(voice.subarray(0, Math.min(voice.length, frames)))
    return [out]
  }
  const gain = musicGain(input.volume)
  const duck = voice && input.duck ? duckingCurve(voice, frames, sampleRate) : null
  const fadeIn = Math.max(1, Math.round(MUSIC_MIX.fadeInSeconds * sampleRate))
  const fadeOut = Math.max(1, Math.round(Math.min(MUSIC_MIX.fadeOutSeconds, (frames / sampleRate) * 0.2) * sampleRate))
  const left = fitMusic(music[0], frames, sampleRate)
  const right = music.length > 1 ? fitMusic(music[1], frames, sampleRate) : left
  const outL = new Float32Array(frames)
  const outR = new Float32Array(frames)
  for (let i = 0; i < frames; i++) {
    let g = gain
    if (i < fadeIn) g *= (i / fadeIn) ** 2
    const fromEnd = frames - 1 - i
    if (fromEnd < fadeOut) g *= (fromEnd / fadeOut) ** 2
    if (duck) g *= duck[i]
    const v = voice && i < voice.length ? voice[i] : 0
    outL[i] = softLimit(v + left[i] * g)
    outR[i] = softLimit(v + right[i] * g)
  }
  return [outL, outR]
}
