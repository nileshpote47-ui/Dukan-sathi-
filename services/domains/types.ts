/*
 * Shop domains (Phase 10, Stage E; master prompt 8). The owner decided on 2026-12-11 that, for now, every website
 * lives only at <name>.dukaansathi.co.in and "स्वतःचं नाव" (the shop's own domain) shows "लवकरच". This interface
 * is what a real registrar will plug into later; until one is chosen and approved, only the test provider exists.
 *
 * Rules a real provider must keep (master prompt 8): the domain is registered in the SHOP OWNER's name, with
 * privacy protection on, never locked to us; the owner can get the transfer code any time; prices come from the
 * registrar (first year and renewal shown separately, in paise); nothing is bought without the owner's explicit tap
 * and a verified payment.
 */

export type DomainProviderId = 'mock'

export interface DomainPrice {
  /** First year, in paise. */
  firstYearPaise: number
  /** Each later year, in paise (often higher than the first year: always shown separately). */
  renewalPaise: number
  currency: 'INR'
}

export interface DomainAvailability {
  /** The full name asked for, lower case (e.g. "shreeganesh.in"). */
  domain: string
  available: boolean
  /** Only when available. */
  price: DomainPrice | null
}

/** The registrant: always the shop owner (never us). */
export interface DomainOwnerContact {
  name: string
  email: string | null
  phone: string
  city: string | null
  state: string | null
  country: 'IN'
}

export interface RegisteredDomain {
  domain: string
  /** Registrar's id for this registration. */
  providerDomainId: string
  /** End of the paid registration (UTC). */
  expiresAt: string
  privacy: boolean
}

export interface DnsRecord {
  type: 'A' | 'CNAME' | 'TXT'
  name: string
  value: string
}

export interface DomainProvider {
  readonly id: DomainProviderId
  /** Is this name free, and what does it cost? */
  checkAvailability(domain: string): Promise<DomainAvailability>
  /** Registers the name in the owner's name with privacy on, for whole years. */
  register(input: { domain: string; years: number; owner: DomainOwnerContact }): Promise<RegisteredDomain>
  /** Adds whole years to a registration. */
  renew(input: { providerDomainId: string; years: number }): Promise<RegisteredDomain>
  /** The code the owner needs to move the domain to another registrar (never withheld). */
  transferCode(providerDomainId: string): Promise<string>
  /** Points the name at the shop website. */
  setDns(input: { providerDomainId: string; records: DnsRecord[] }): Promise<void>
}

export type DomainErrorCode = 'not_configured' | 'invalid_domain' | 'unavailable' | 'provider_error'

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'DomainError'
  }
}
