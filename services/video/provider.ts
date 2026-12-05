import 'server-only'
import { DEFAULT_VIDEO_MODEL, type VideoProviderId } from '@/lib/config/ai-video'
import { AIError } from '@/services/ai/types'
import { MockVideoClipProvider } from './providers/mock'
import { OmniClipProvider } from './providers/omni'
import type { VideoClipProvider } from './types'

/**
 * VIDEO_PROVIDER = omni | mock; unset = omni when GEMINI_API_KEY is set, otherwise AI video is off.
 * VIDEO_MODEL    = model id (default DEFAULT_VIDEO_MODEL).
 */
export function getVideoClipConfig(): { provider: VideoProviderId; model: string } | null {
  const chosen = process.env.VIDEO_PROVIDER?.trim().toLowerCase() || (process.env.GEMINI_API_KEY ? 'omni' : '')
  if (chosen === 'omni') {
    if (!process.env.GEMINI_API_KEY) return null
    return { provider: 'omni', model: process.env.VIDEO_MODEL?.trim() || DEFAULT_VIDEO_MODEL }
  }
  // The test provider must never serve real users.
  if (chosen === 'mock' && process.env.VERCEL_ENV !== 'production') return { provider: 'mock', model: 'mock-omni-flash' }
  return null
}

export const isVideoClipConfigured = () => getVideoClipConfig() !== null

export function getVideoClipProvider(): VideoClipProvider {
  const config = getVideoClipConfig()
  if (!config) throw new AIError('not_configured', 'AI video is not configured')
  return config.provider === 'omni' ? new OmniClipProvider(process.env.GEMINI_API_KEY!, config.model) : new MockVideoClipProvider()
}
