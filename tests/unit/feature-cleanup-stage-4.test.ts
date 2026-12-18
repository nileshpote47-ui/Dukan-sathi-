import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/* Feature cleanup stage 4 (owner's choices 2026-12-17, "हो, preview बनव" 2026-12-18): simpler features. */

const read = (path: string) => readFileSync(path, 'utf8')

describe('simpler features', () => {
  it('offers the paid AI picture on the poster only, not in the reel or the carousel', () => {
    for (const path of ['app/dashboard/content/[id]/storyboard/page.tsx', 'app/dashboard/content/[id]/carousel/page.tsx']) {
      expect(read(path)).toContain('aiAvailable={false}')
      expect(read(path)).not.toContain('isImageGenerationConfigured')
    }
    expect(read('app/dashboard/content/[id]/poster/page.tsx')).not.toContain('aiAvailable={false}')
  })

  it('shows AI video only as the folded Premium card', () => {
    const page = read('app/dashboard/content/[id]/storyboard/page.tsx')
    expect(page.match(/<ReelAiVideoPanel/g)).toHaveLength(1)
  })

  it('folds the weekly posting times on the calendar once they are set', () => {
    expect(read('app/dashboard/calendar/page.tsx')).toMatch(/<details data-testid="slots-fold" open=\{slots\.length === 0\}/)
  })

  it('shows the referral numbers only once someone joined', () => {
    expect(read('app/dashboard/refer/page.tsx')).toMatch(/\{summary\.joined > 0 && \(\s*<section aria-labelledby="refer-counts"/)
  })
})
