import 'server-only'
import type { VideoProviderId } from '@/lib/config/ai-video'
import { AIError } from '@/services/ai/types'
import { MockVideoClipProvider } from './providers/mock'
import { VeoClipProvider } from './providers/veo'
import type { VideoClipProvider } from './types'

/** VIDEO_PROVIDER = veo | mock; unset = veo when GEMINI_API_KEY is set, otherwise AI video is off. */
export function getVideoClipConfig(): { provider: VideoProviderId; model: string | null } | null {
  const chosen = process.env.VIDEO_PROVIDER?.trim().toLowerCase() || (process.env.GEMINI_API_KEY ? 'veo' : '')
  if (chosen === 'veo') {
    if (!process.env.GEMINI_API_KEY) return null
    return { provider: 'veo', model: process.env.VIDEO_MODEL?.trim() || null }
  }
  // The test provider must never serve real users.
  if (chosen === 'mock' && process.env.VERCEL_ENV !== 'production') return { provider: 'mock', model: 'mock-veo-lite' }
  return null
}

export const isVideoClipConfigured = () => getVideoClipConfig() !== null

export function getVideoClipProvider(): VideoClipProvider {
  const config = getVideoClipConfig()
  if (!config) throw new AIError('not_configured', 'AI video is not configured')
  return config.provider === 'veo' ? new VeoClipProvider(process.env.GEMINI_API_KEY!, config.model) : new MockVideoClipProvider()
}
