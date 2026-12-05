'use client'

import { ArrayBufferTarget, Muxer } from 'mp4-muxer'
import { AI_CLIP } from '@/lib/config/ai-video'
import { REEL_VIDEO, REEL_VIDEO_CODECS } from '@/lib/config/media'
import { drawReelFrame, REEL_FONT, type ReelSource } from '@/lib/media/reel-frame'
import { buildTimeline, clipSpan, clipTime, frameAt, frameCount, frameTimestamp, sceneBackgrounds, type PartClip } from '@/lib/media/reel-timeline'
import type { StoryboardScene } from '@/lib/media/storyboard'

/*
 * Reel video renderer (browser only, free: no video service). Draws each frame of the saved storyboard on a
 * 720×1280 canvas with drawReelFrame (the same drawing as the live preview: picture or shop photo, typed text,
 * shop name) — encodes it with the phone's own H.264 encoder (WebCodecs), adds the voiceover (AAC, or Opus where
 * the browser has no AAC encoder) and writes an MP4 with mp4-muxer. The server checks the file again.
 */

const { width: W, height: H, fps: FPS } = REEL_VIDEO

export interface ReelVideoSupport {
  /** H.264 codec string that can be encoded here, or null. */
  videoCodec: string | null
  aac: boolean
  opus: boolean
}

export async function reelVideoSupport(): Promise<ReelVideoSupport> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return { videoCodec: null, aac: false, opus: false }
  let videoCodec: string | null = null
  for (const codec of REEL_VIDEO_CODECS) {
    const result = await VideoEncoder.isConfigSupported({ codec, width: W, height: H, bitrate: REEL_VIDEO.videoBitrate, framerate: FPS }).catch(() => null)
    if (result?.supported) {
      videoCodec = codec
      break
    }
  }
  const audio = async (codec: string) =>
    typeof AudioEncoder !== 'undefined' &&
    Boolean((await AudioEncoder.isConfigSupported({ codec, sampleRate: REEL_VIDEO.audioSampleRate, numberOfChannels: 1, bitrate: REEL_VIDEO.audioBitrate }).catch(() => null))?.supported)
  return { videoCodec, aac: await audio('mp4a.40.2'), opus: await audio('opus') }
}

export interface RenderReelInput {
  scenes: Pick<StoryboardScene, 'id' | 'on_screen_text' | 'asset_id' | 'transition' | 'duration_seconds'>[]
  /** Signed URLs of the scene pictures, by media asset id. */
  urls: Record<string, string>
  businessName: string
  /** Signed URL of the saved voiceover MP3, if any. */
  audioUrl?: string | null
  /** Scene assets that are AI video clips (drawn frame by frame; their own sound is not used). */
  videoIds?: string[]
  /** The shop's own photos, shown behind scenes that have no picture (in turn). */
  shopPhotoIds?: string[]
  /** The reel's AI video parts (Premium): each part's video plays behind its scenes without their own picture. */
  partClips?: PartClip[]
  onProgress?: (fraction: number) => void
  signal?: AbortSignal
}

export interface RenderedReel {
  blob: Blob
  width: number
  height: number
  duration: number
  videoCodec: string
  audioCodec: 'aac' | 'opus' | null
}

export class ReelRenderError extends Error {
  constructor(public readonly reason: 'unsupported' | 'audio_unsupported' | 'picture' | 'audio' | 'encode' | 'aborted') {
    super(reason)
    this.name = 'ReelRenderError'
  }
}

async function loadBitmap(url: string): Promise<ImageBitmap> {
  const response = await fetch(url)
  if (!response.ok) throw new ReelRenderError('picture')
  return createImageBitmap(await response.blob())
}

async function decodeAudio(url: string): Promise<Float32Array> {
  const response = await fetch(url)
  if (!response.ok) throw new ReelRenderError('audio')
  const bytes = await response.arrayBuffer()
  // Decoding in an offline context at 48 kHz also resamples.
  const context = new OfflineAudioContext(1, 1, REEL_VIDEO.audioSampleRate)
  const buffer = await context.decodeAudioData(bytes).catch(() => {
    throw new ReelRenderError('audio')
  })
  if (buffer.numberOfChannels === 1) return buffer.getChannelData(0)
  // Mix down to mono.
  const out = new Float32Array(buffer.length)
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < out.length; i++) out[i] += data[i] / buffer.numberOfChannels
  }
  return out
}

/** Loads an AI clip as a muted video element ready for seeking (from a local copy, so the canvas stays readable). */
async function loadVideo(url: string): Promise<HTMLVideoElement> {
  const response = await fetch(url)
  if (!response.ok) throw new ReelRenderError('picture')
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = URL.createObjectURL(await response.blob())
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve()
    video.onerror = () => reject(new ReelRenderError('picture'))
  })
  return video
}

/** Moves a clip to a time (looping when the scene is longer than the clip). */
async function seek(video: HTMLVideoElement, seconds: number) {
  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 8
  const target = Math.min(seconds % duration, duration - 0.05)
  if (Math.abs(video.currentTime - target) < 0.001) return
  await new Promise<void>((resolve) => {
    const done = () => {
      video.removeEventListener('seeked', done)
      resolve()
    }
    video.addEventListener('seeked', done)
    video.currentTime = target
  })
}

/** Render the reel to an MP4 (throws ReelRenderError). */
export async function renderReel(input: RenderReelInput): Promise<RenderedReel> {
  const support = await reelVideoSupport()
  if (!support.videoCodec) throw new ReelRenderError('unsupported')
  const check = () => {
    if (input.signal?.aborted) throw new ReelRenderError('aborted')
  }

  // Fonts (Marathi/Hindi shaping needs the font loaded before drawing), pictures and voice.
  const sample = input.scenes.map((s) => s.on_screen_text).join(' ').slice(0, 200) || input.businessName
  await Promise.all([document.fonts.load(`700 80px ${REEL_FONT}`, sample), document.fonts.load(`700 30px ${REEL_FONT}`, input.businessName)]).catch(() => undefined)
  // Scene pictures and AI clips; scenes without one show the shop's photos.
  const partClips = (input.partClips ?? []).filter((p) => input.urls[p.clipId])
  const backgrounds = sceneBackgrounds(input.scenes, (input.shopPhotoIds ?? []).filter((id) => input.urls[id]), partClips)
  const images = new Map<string, ReelSource>()
  const videoIds = new Set([...(input.videoIds ?? []), ...partClips.map((p) => p.clipId)])
  for (const id of new Set(backgrounds.filter((a): a is string => Boolean(a && input.urls[a])))) {
    images.set(id, videoIds.has(id) ? await loadVideo(input.urls[id]) : await loadBitmap(input.urls[id]))
  }
  let samples: Float32Array | null = null
  let audioCodec: 'aac' | 'opus' | null = null
  if (input.audioUrl) {
    audioCodec = support.aac ? 'aac' : support.opus ? 'opus' : null
    if (!audioCodec) throw new ReelRenderError('audio_unsupported')
    samples = await decodeAudio(input.audioUrl)
  }
  check()

  const timeline = buildTimeline(input.scenes, samples ? samples.length / REEL_VIDEO.audioSampleRate : null)
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: W, height: H, frameRate: FPS },
    audio: audioCodec ? { codec: audioCodec, numberOfChannels: 1, sampleRate: REEL_VIDEO.audioSampleRate } : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  })

  let failure: unknown = null
  const videoEncoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => (failure = e) })
  videoEncoder.configure({ codec: support.videoCodec, width: W, height: H, bitrate: REEL_VIDEO.videoBitrate, framerate: FPS, avc: { format: 'avc' } })

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new ReelRenderError('unsupported')

  const frames = frameCount(timeline.duration)
  const keyEvery = FPS * REEL_VIDEO.keyFrameSeconds
  try {
    for (let i = 0; i < frames; i++) {
      check()
      if (failure) throw new ReelRenderError('encode')
      // AI videos: show the video's frame for this moment (a part video runs over its part's scenes; an older
      // per-scene clip starts with its scene), also for the next scene while fading in.
      const at = frameAt(timeline, i / FPS)
      for (const index of at.fadeIn > 0 ? [at.index, at.index + 1] : [at.index]) {
        const id = backgrounds[index]
        const source = id ? images.get(id) : undefined
        if (id && source instanceof HTMLVideoElement) {
          const seconds = Number.isFinite(source.duration) && source.duration > 0 ? source.duration : AI_CLIP.seconds
          await seek(source, clipTime(i / FPS, clipSpan(timeline, index, id, partClips), seconds))
        }
      }
      drawReelFrame(ctx, { timeline, t: i / FPS, backgrounds, sources: images, businessName: input.businessName })
      const frame = new VideoFrame(canvas, { timestamp: frameTimestamp(i), duration: frameTimestamp(1) })
      videoEncoder.encode(frame, { keyFrame: i % keyEvery === 0 })
      frame.close()
      // Keep the encoder queue short (memory on phones) and let the page update the progress.
      while (videoEncoder.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 1))
      if (i % 15 === 0) {
        input.onProgress?.((i / frames) * (samples ? 0.9 : 0.97))
        await new Promise((r) => setTimeout(r, 0))
      }
    }
    await videoEncoder.flush()
    if (failure) throw new ReelRenderError('encode')

    if (samples && audioCodec) {
      const audioEncoder = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => (failure = e) })
      audioEncoder.configure({
        codec: audioCodec === 'aac' ? 'mp4a.40.2' : 'opus',
        sampleRate: REEL_VIDEO.audioSampleRate,
        numberOfChannels: 1,
        bitrate: REEL_VIDEO.audioBitrate,
      })
      // The voice, then silence until the end of the video (never longer than the video).
      const total = Math.round(timeline.duration * REEL_VIDEO.audioSampleRate)
      const block = 1024
      for (let at = 0; at < total; at += block) {
        check()
        const n = Math.min(block, total - at)
        const data = new Float32Array(n)
        if (at < samples.length) data.set(samples.subarray(at, Math.min(samples.length, at + n)))
        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate: REEL_VIDEO.audioSampleRate,
          numberOfFrames: n,
          numberOfChannels: 1,
          timestamp: Math.round((at * 1_000_000) / REEL_VIDEO.audioSampleRate),
          data,
        })
        audioEncoder.encode(audioData)
        audioData.close()
        while (audioEncoder.encodeQueueSize > 16) await new Promise((r) => setTimeout(r, 1))
      }
      await audioEncoder.flush()
      audioEncoder.close()
      if (failure) throw new ReelRenderError('encode')
    }
    muxer.finalize()
  } catch (error) {
    if (error instanceof ReelRenderError) throw error
    throw new ReelRenderError('encode')
  } finally {
    if (videoEncoder.state !== 'closed') videoEncoder.close()
    for (const image of images.values()) {
      if (image instanceof HTMLVideoElement) URL.revokeObjectURL(image.src)
      else if (image instanceof ImageBitmap) image.close()
    }
  }
  input.onProgress?.(1)
  return {
    blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }),
    width: W,
    height: H,
    duration: timeline.duration,
    videoCodec: support.videoCodec,
    audioCodec,
  }
}
