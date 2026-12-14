import type { SynqoraProviderId } from '@/lib/config/synqora'
import type { StudyIntake } from '@/lib/synqora/intake'

/*
 * Synqora boundary (competitor features stage 19). The app depends only on this interface; the HTTP client lives in
 * services/synqora/providers/* and never reaches pages or components. Contract: docs/SYNQORA_STUDY_API.md.
 */

export interface StudyRequest {
  /** DukaanSathi's id for the request (synqora_studies.id); Synqora sends it back with the study. */
  requestId: string
  /** Where Synqora sends the signed study (DukaanSathi's /api/synqora/callback). */
  callbackUrl: string
  /** Only the shop's business details (lib/synqora/intake.ts). */
  intake: StudyIntake
}

export interface SynqoraProvider {
  readonly id: SynqoraProviderId
  /** Asks Synqora to study the shop. Resolves when Synqora accepted the request; the study comes later by callback. */
  requestStudy(request: StudyRequest): Promise<void>
  /** Asks Synqora to remove everything it kept for this request (the owner removed the study). */
  forget(requestId: string): Promise<void>
}

export type SynqoraErrorCode = 'timeout' | 'network' | 'refused' | 'not_configured'

export class SynqoraError extends Error {
  constructor(
    readonly code: SynqoraErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'SynqoraError'
  }
}
