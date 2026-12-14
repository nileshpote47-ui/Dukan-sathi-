import { SynqoraError, type StudyRequest, type SynqoraProvider } from '../types'

/*
 * Synqora for automated tests (SYNQORA_PROVIDER=mock; never in production). No network: a request is only kept in
 * memory, and the test then plays Synqora by sending a signed callback itself. A description containing
 * "[mock:fail]" makes Synqora refuse the request (the claim is given back).
 */
export const MOCK_FAIL_MARK = '[mock:fail]'

const requests: StudyRequest[] = []
const forgotten: string[] = []

export class MockSynqoraProvider implements SynqoraProvider {
  readonly id = 'mock'

  async requestStudy(request: StudyRequest): Promise<void> {
    if (request.intake.description.includes(MOCK_FAIL_MARK)) throw new SynqoraError('refused', 'Synqora (mock) refused the request')
    requests.push(structuredClone(request))
  }

  async forget(requestId: string): Promise<void> {
    forgotten.push(requestId)
  }
}

/** What the mock received (unit tests only). */
export const mockSynqoraCalls = () => ({ requests: [...requests], forgotten: [...forgotten] })
export function resetMockSynqora(): void {
  requests.length = 0
  forgotten.length = 0
}
