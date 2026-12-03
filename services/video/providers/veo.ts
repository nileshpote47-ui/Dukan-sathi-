import { GenerateVideosOperation, GoogleGenAI } from '@google/genai'
import { AI_CLIP, VEO_FALLBACK_MODEL, VEO_MODEL_PREFERENCE } from '@/lib/config/ai-video'
import { log } from '@/lib/observability/log'
import { VIDEO_MAX_BYTES } from '@/lib/config/media'
import { toAIError } from '@/services/ai/providers/gemini'
import { AIError } from '@/services/ai/types'
import type { ClipRequest, ClipStatus, VideoClipProvider } from '../types'

/**
 * Google Veo through the Gemini Developer API (@google/genai), with the same key as the text AI (GEMINI_API_KEY).
 * Everything Veo-specific stays here. One clip per tap, no automatic retries.
 */

let discovered: string | null = null

/** VIDEO_MODEL, or the Lite (then Fast) Veo model this key can use, found once per server instance. */
async function resolveModel(client: GoogleGenAI, configured: string | null): Promise<string> {
  if (configured) return configured
  if (discovered) return discovered
  const names: string[] = []
  try {
    const pager = await client.models.list({ config: { pageSize: 100 } })
    for await (const model of pager) {
      const name = (model.name ?? '').replace(/^models\//, '')
      const actions = model.supportedActions ?? []
      if (name.includes('veo') && (!actions.length || actions.includes('predictLongRunning'))) names.push(name)
    }
  } catch (error) {
    throw toAIError(error)
  }
  // Newest first, stable before preview, then the preferred tier (Lite, then Fast).
  names.sort((a, b) => Number(a.includes('preview')) - Number(b.includes('preview')) || b.localeCompare(a))
  for (const tier of VEO_MODEL_PREFERENCE) {
    const match = names.find((n) => n.includes(tier))
    if (match) return (discovered = match)
  }
  // Not listed for this key: try the Lite model anyway, so Google's own answer (e.g. "paid tier only") is logged.
  log.warn('[ai-video] no Veo Lite/Fast model listed', { found: names.join(', ').slice(0, 300) || 'none' })
  return VEO_FALLBACK_MODEL
}

export class VeoClipProvider implements VideoClipProvider {
  readonly id = 'veo'
  private readonly client: GoogleGenAI

  constructor(
    private readonly apiKey: string,
    private readonly configuredModel: string | null,
  ) {
    this.client = new GoogleGenAI({ apiKey })
  }

  async start({ prompt, negativePrompt }: ClipRequest) {
    const model = await resolveModel(this.client, this.configuredModel)
    try {
      const operation = await this.client.models.generateVideos({
        model,
        prompt,
        config: {
          numberOfVideos: 1,
          aspectRatio: AI_CLIP.aspectRatio,
          resolution: AI_CLIP.resolution,
          durationSeconds: AI_CLIP.seconds,
          negativePrompt,
          httpOptions: { timeout: 30_000, retryOptions: { attempts: 1 } },
        },
      })
      if (!operation.name) throw new AIError('invalid_response', 'Veo returned no operation')
      return { operation: operation.name, model }
    } catch (error) {
      throw toAIError(error)
    }
  }

  async check(name: string): Promise<ClipStatus> {
    const pending = new GenerateVideosOperation()
    pending.name = name
    let operation: GenerateVideosOperation
    try {
      operation = await this.client.operations.getVideosOperation({ operation: pending, config: { httpOptions: { timeout: 20_000 } } })
    } catch (error) {
      throw toAIError(error)
    }
    if (!operation.done) return { done: false }
    if (operation.error) throw new AIError('unavailable', `Veo failed: ${JSON.stringify(operation.error).slice(0, 160)}`)
    const response = operation.response
    const video = response?.generatedVideos?.[0]?.video
    if (!video) {
      if (response?.raiMediaFilteredCount) throw new AIError('blocked', `Veo filtered the clip: ${(response.raiMediaFilteredReasons ?? []).join('; ').slice(0, 160)}`)
      throw new AIError('empty_response', 'Veo returned no video')
    }
    if (video.videoBytes) return { done: true, bytes: new Uint8Array(Buffer.from(video.videoBytes, 'base64')) }
    if (!video.uri) throw new AIError('empty_response', 'Veo returned no video link')

    // The file link needs the key (sent as a header, never in a URL that could be logged).
    const res = await fetch(video.uri, { headers: { 'x-goog-api-key': this.apiKey }, cache: 'no-store', signal: AbortSignal.timeout(60_000) }).catch((e) => {
      throw toAIError(e)
    })
    if (!res.ok) throw new AIError('unavailable', `Veo download failed (${res.status})`)
    const bytes = new Uint8Array(await res.arrayBuffer())
    if (!bytes.length || bytes.length > VIDEO_MAX_BYTES) throw new AIError('invalid_response', 'Veo clip has an unexpected size')
    return { done: true, bytes }
  }
}
