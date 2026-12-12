/** Top-level names a shop domain may use (a real registrar's list will be checked again when one is chosen). */
export const DOMAIN_ENDINGS = ['in', 'co.in', 'com', 'shop', 'store'] as const

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/

/** Lower-cases and checks a domain name such as "shreeganesh.in" (ASCII only; no sub-domains). */
export function normalizeDomain(input: string): string | null {
  const domain = input.trim().toLowerCase().replace(/\.$/, '')
  if (domain.length > 253) return null
  const ending = DOMAIN_ENDINGS.filter((e) => domain.endsWith(`.${e}`)).sort((a, b) => b.length - a.length)[0]
  if (!ending) return null
  const name = domain.slice(0, -(ending.length + 1))
  if (!LABEL.test(name) || name.includes('--')) return null
  return domain
}
