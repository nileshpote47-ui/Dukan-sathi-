import { normalizeDomain } from '../names'
import { DomainError, type DomainAvailability, type DomainProvider, type RegisteredDomain } from '../types'

/**
 * TEST PROVIDER ONLY (DOMAIN_PROVIDER=mock, never in production): answers like a registrar without buying
 * anything. Names that start with "taken" are not available; prices are fixed test values.
 */
export class MockDomainProvider implements DomainProvider {
  readonly id = 'mock' as const
  private readonly registered = new Map<string, RegisteredDomain>()

  constructor(private readonly now: () => Date = () => new Date()) {}

  private name(input: string): string {
    const domain = normalizeDomain(input)
    if (!domain) throw new DomainError('invalid_domain', 'Not a valid domain name')
    return domain
  }

  async checkAvailability(input: string): Promise<DomainAvailability> {
    const domain = this.name(input)
    const available = !domain.startsWith('taken') && !this.registered.has(domain)
    return { domain, available, price: available ? { firstYearPaise: 49900, renewalPaise: 89900, currency: 'INR' } : null }
  }

  private yearsFrom(from: Date, years: number): string {
    const end = new Date(from)
    end.setUTCFullYear(end.getUTCFullYear() + years)
    return end.toISOString()
  }

  async register(input: { domain: string; years: number; owner: { name: string } }): Promise<RegisteredDomain> {
    if (!Number.isInteger(input.years) || input.years < 1 || input.years > 10) throw new DomainError('invalid_domain', 'Years must be 1 to 10')
    if (!input.owner.name.trim()) throw new DomainError('invalid_domain', 'The owner name is needed')
    const { domain, available } = await this.checkAvailability(input.domain)
    if (!available) throw new DomainError('unavailable', 'This name is taken')
    const record: RegisteredDomain = { domain, providerDomainId: `mock_dom_${domain}`, expiresAt: this.yearsFrom(this.now(), input.years), privacy: true }
    this.registered.set(domain, record)
    return record
  }

  private find(providerDomainId: string): RegisteredDomain {
    const record = [...this.registered.values()].find((r) => r.providerDomainId === providerDomainId)
    if (!record) throw new DomainError('provider_error', 'Unknown domain')
    return record
  }

  async renew(input: { providerDomainId: string; years: number }): Promise<RegisteredDomain> {
    if (!Number.isInteger(input.years) || input.years < 1 || input.years > 10) throw new DomainError('invalid_domain', 'Years must be 1 to 10')
    const record = this.find(input.providerDomainId)
    const from = new Date(Math.max(Date.parse(record.expiresAt), this.now().getTime()))
    const renewed = { ...record, expiresAt: this.yearsFrom(from, input.years) }
    this.registered.set(record.domain, renewed)
    return renewed
  }

  async transferCode(providerDomainId: string): Promise<string> {
    return `MOCK-${this.find(providerDomainId).domain.replace(/[^a-z0-9]/g, '').toUpperCase().slice(0, 12)}`
  }

  async setDns(input: { providerDomainId: string; records: { type: string; name: string; value: string }[] }): Promise<void> {
    this.find(input.providerDomainId)
    if (!input.records.length) throw new DomainError('invalid_domain', 'No DNS records')
  }
}
