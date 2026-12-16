import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'

/*
 * Competitor features stage 11: "Reel आणि carousel screens सोपे". One main button near the top; voiceover, AI video and
 * the carousel's design/size/shop details are folded (FoldCard). Only the layout moved: same actions, credits and data.
 */

const read = (path: string) => readFileSync(path, 'utf8')
const NEW_KEYS = ['reel.saveToMake', 'reel.fold.voiceOff', 'reel.fold.voiceOn', 'reel.fold.aiVideo', 'carousel.moreText', 'carousel.designFold'] as const

describe('stage 11 words', () => {
  it('every new word is in English, Marathi and Hindi, with the same {placeholders}', () => {
    const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
    for (const key of NEW_KEYS) {
      for (const lang of [en, mr, hi] as Record<string, string>[]) {
        expect(lang[key], key).toBeTruthy()
        expect(holes(lang[key]), key).toEqual(holes((en as Record<string, string>)[key]))
      }
    }
  })

  it('the removed "make the video below" line is gone from the words and the code', () => {
    for (const lang of [en, mr, hi] as Record<string, string>[]) expect(lang['reel.videoBelow']).toBeUndefined()
    expect(read('components/media/storyboard-editor.tsx')).not.toContain('reel.videoBelow')
  })

  it('stage 34: the voice and music sit in the video card, so the "open it below the scenes" lines are gone', () => {
    for (const lang of [en, mr, hi] as Record<string, string>[]) {
      for (const key of ['reelVideo.noVoice', 'reelVideo.withVoice', 'reelVideo.noMusic', 'reelVideo.withMusic']) expect(lang[key], key).toBeUndefined()
    }
  })
})

describe('stage 11 layout', () => {
  const page = read('app/dashboard/content/[id]/storyboard/page.tsx')
  const editor = read('components/media/storyboard-editor.tsx')
  const carousel = read('components/media/carousel-editor.tsx')
  const fold = read('components/ui/fold-card.tsx')

  it('voiceover and AI video are folded below the scenes; the video panel sits in the editor under the preview', () => {
    expect(page).toMatch(/<FoldCard[\s\S]*?testId="voice-fold"[\s\S]*?<VoiceoverPanel[^>]*?\sbare\s/)
    expect(page).toMatch(/<FoldCard[\s\S]*?testId="ai-video-fold"[\s\S]*?<ReelAiVideoPanel\s+bare/)
    expect(page).toMatch(/videoPanel=\{\s*<ReelVideoPanel/)
    expect(editor).toContain('videoPanel')
  })

  it('the carousel keeps one large Save button and folds design, size and shop details', () => {
    expect(carousel).toMatch(/testId="carousel-design"/)
    expect(carousel).toContain("t('carousel.designFold')")
    expect(carousel).toContain("t('carousel.moreText')")
  })

  it('a fold never closes by itself (only the owner closes it) and works without JavaScript', () => {
    expect(fold).toContain('<details')
    expect(fold).toContain('<summary')
    expect(fold).toMatch(/if \(defaultOpen\) \{?\s*setOpen\(true\)/)
    expect(fold).not.toMatch(/setOpen\(false\)/)
  })
})
