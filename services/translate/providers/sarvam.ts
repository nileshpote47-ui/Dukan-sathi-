import 'server-only'
import { TRANSLATE_MODEL, TRANSLATE_TIMEOUT_MS, type TranslateSource } from '@/lib/config/translate'
import { AIError } from '@/services/ai/types'
import { sarvamError } from '@/services/voice/providers/sarvam'
import type { TranslateProvider } from '../types'

/*
 * Sarvam Translate (Mayura), made for Indian languages. Plain HTTPS (no SDK): POST /translate with the
 * server-only SARVAM_API_KEY in the api-subscription-key header. One call, no retries. The key and the text
 * are never logged.
 */
const ENDPOINT = 'https://api.sarvam.ai/translate'

export class SarvamTranslateProvider implements TranslateProvider {
  readonly id = 'sarvam'

  constructor(private readonly options: { apiKey?: string; fetchImpl?: typeof fetch } = {}) {}

  async toEnglish(text: string, source: TranslateSource): Promise<string> {
    if (!this.options.apiKey) throw new AIError('not_configured', 'SARVAM_API_KEY is not set')
    let response: Response
    try {
      response = await (this.options.fetchImpl ?? fetch)(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'api-subscription-key': this.options.apiKey },
        body: JSON.stringify({ input: text, source_language_code: source, target_language_code: 'en-IN', model: TRANSLATE_MODEL, mode: 'formal' }),
        signal: AbortSignal.timeout(TRANSLATE_TIMEOUT_MS),
      })
    } catch (error) {
      if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        throw new AIError('timeout', 'Sarvam translate request timed out', { cause: error })
      }
      throw new AIError('unavailable', 'Sarvam translate request failed', { cause: error })
    }
    const body = await response.text()
    if (!response.ok) throw sarvamError(response.status, body, 'translate')
    let translated: unknown
    try {
      translated = (JSON.parse(body) as { translated_text?: unknown }).translated_text
    } catch (error) {
      throw new AIError('invalid_response', 'Sarvam translate returned invalid JSON', { cause: error })
    }
    if (typeof translated !== 'string' || !translated.trim()) throw new AIError('empty_response', 'Sarvam translate returned no text')
    return translated
  }
}
