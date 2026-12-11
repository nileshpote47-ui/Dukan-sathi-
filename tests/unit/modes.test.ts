import { describe, expect, it } from 'vitest'
import { liteTabFor } from '@/lib/config/navigation'
import { isLiteModeOn, resolveMode, type ModeInputs } from '@/lib/modes/resolve'

const base: ModeInputs = { liteEnabled: true, switchGranted: false, paidPlan: false, setupComplete: false, preferred: null }

describe('Lite or Pro (owner decisions 1–4, 15, 16)', () => {
  it('LITE_MODE off keeps today\'s app: Pro, no switch', () => {
    expect(resolveMode({ ...base, liteEnabled: false })).toEqual({ mode: 'PRO', switchAvailable: false })
    expect(resolveMode({ ...base, liteEnabled: false, preferred: 'LITE' })).toEqual({ mode: 'PRO', switchAvailable: false })
  })

  it('a new owner starts in Lite without a switch, whatever they prefer', () => {
    expect(resolveMode(base)).toEqual({ mode: 'LITE', switchAvailable: false })
    expect(resolveMode({ ...base, preferred: 'PRO' })).toEqual({ mode: 'LITE', switchAvailable: false })
  })

  it('owners with posts or a paid plan (granted), a paid plan now, or a complete setup get the switch, Pro first', () => {
    for (const extra of [{ switchGranted: true }, { paidPlan: true }, { setupComplete: true }]) {
      expect(resolveMode({ ...base, ...extra })).toEqual({ mode: 'PRO', switchAvailable: true })
      expect(resolveMode({ ...base, ...extra, preferred: 'LITE' })).toEqual({ mode: 'LITE', switchAvailable: true })
    }
  })

  it('reads the LITE_MODE switch strictly', () => {
    for (const on of ['on', 'ON', '1', 'true', ' on ']) expect(isLiteModeOn(on)).toBe(true)
    for (const off of [undefined, '', 'off', '0', 'false', 'yes']) expect(isLiteModeOn(off)).toBe(false)
  })
})

describe('Lite tabs', () => {
  it('highlights the right tab', () => {
    expect(liteTabFor('/dashboard')).toBe('/dashboard')
    expect(liteTabFor('/dashboard/help')).toBe('/dashboard/help')
    expect(liteTabFor('/dashboard/setup')).toBe('/dashboard')
    expect(liteTabFor('/dashboard/setup/review-qr')).toBe('/dashboard')
    expect(liteTabFor('/dashboard/setupx')).toBeNull()
    expect(liteTabFor('/dashboard/my-dukaan')).toBe('/dashboard/my-dukaan')
    expect(liteTabFor('/dashboard/business/edit')).toBe('/dashboard/my-dukaan')
    expect(liteTabFor('/dashboard/settings')).toBe('/dashboard/my-dukaan')
    expect(liteTabFor('/dashboard/create')).toBeNull()
    expect(liteTabFor('/dashboard/businesses')).toBeNull()
  })
})
