import 'server-only'
import { SYNQORA_TIMEOUT_MS } from '@/lib/config/synqora'
import { signedHeaders } from '@/lib/synqora/signature'
import { SynqoraError, type StudyRequest, type SynqoraProvider } from '../types'

/*
 * Synqora over HTTPS (competitor features stage 19; docs/SYNQORA_STUDY_API.md). Every request is signed with the
 * shared secret (lib/synqora/signature.ts). One try, no retries: a request Synqora did not accept is given back to the
 * owner, who can tap again. Nothing but the request id and the intake is sent.
 */
export class HttpSynqoraProvider implements SynqoraProvider {
  readonly id = 'http'

  constructor(private readonly config: { baseUrl: string; secret: string }) {}

  private async post(path: string, payload: unknown): Promise<void> {
    const body = JSON.stringify(payload)
    let response: Response
    try {
      response = await fetch(`${this.config.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...signedHeaders(this.config.secret, body) },
        body,
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(SYNQORA_TIMEOUT_MS),
      })
    } catch (error) {
      const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')
      throw new SynqoraError(timedOut ? 'timeout' : 'network', timedOut ? 'Synqora did not answer in time' : 'Synqora could not be reached')
    }
    // The body is never read into logs (it could repeat the intake).
    await response.body?.cancel().catch(() => undefined)
    if (!response.ok) throw new SynqoraError('refused', `Synqora answered ${response.status}`)
  }

  requestStudy(request: StudyRequest): Promise<void> {
    return this.post('/api/study', request)
  }

  forget(requestId: string): Promise<void> {
    return this.post('/api/forget', { requestId })
  }
}
