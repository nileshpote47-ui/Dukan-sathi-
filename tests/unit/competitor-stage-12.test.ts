import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'

/*
 * Competitor features stage 12: "Poster आणि Publish screens सोपे". One main button near the top; the design, the
 * AI poster, the post text and the picture choice are folded. Only the layout moved: same actions, checks, credits.
 */

const read = (path: string) => readFileSync(path, 'utf8')
const NEW_KEYS = [
  'poster.designFold',
  'poster.fold.ai',
  'publishing.form.pickFirst',
  'publishing.form.editText',
  'publishing.form.changePicture',
  'publishing.form.changeMedia',
  'publishing.form.mediaShown',
] as const

describe('stage 12 words', () => {
  it('every new word is in English, Marathi and Hindi', () => {
    for (const key of NEW_KEYS) for (const lang of [en, mr, hi] as Record<string, string>[]) expect(lang[key], key).toBeTruthy()
  })
})

describe('stage 12 layout', () => {
  const poster = read('components/media/poster-editor.tsx')
  const publish = read('components/publishing/publish-form.tsx')
  const fold = read('components/ui/fold-card.tsx')

  it('poster: one large Save button; design and the AI poster are folded, the designs drawn only once opened', () => {
    expect(poster).toMatch(/variant="accent" size="xl"[\s\S]*?onClick=\{onSave\}/)
    expect(poster).toMatch(/<FoldCard\s+testId="poster-design"\s+lazy/)
    expect(poster).toMatch(/<FoldCard testId="poster-ai"[\s\S]*?<DirectPosterPanel\s+bare/)
    // The picture comes before the folds.
    expect(poster.indexOf('<PicturePicker')).toBeLessThan(poster.indexOf('testId="poster-design"'))
  })

  it('publish: preview before the folded text and picture, one large button at the end', () => {
    const preview = publish.indexOf("t('publishing.form.preview')")
    expect(preview).toBeGreaterThan(0)
    expect(preview).toBeLessThan(publish.indexOf('testId="publish-text"'))
    expect(publish.indexOf('testId="publish-text"')).toBeLessThan(publish.indexOf('testId="publish-media"'))
    expect(publish).toMatch(/variant="accent"\s+size="xl"/)
  })

  it('a fold with a problem inside opens by itself', () => {
    expect(publish).toMatch(/testId="publish-text"[\s\S]*?defaultOpen=\{shownIssues\.some\(\(i\) => captionKeys\.includes\(i\.key\)\)\}/)
    expect(publish).toMatch(/testId="publish-media"[\s\S]*?defaultOpen=\{shownIssues\.some\(\(i\) => mediaKeys\.includes\(i\.key\)\)\}/)
    expect(publish).toContain("'publishing.validation.captionTooLong'")
    expect(publish).toContain("'publishing.validation.needsVideo'")
  })

  it('a lazy fold draws its content only after it was opened once', () => {
    expect(fold).toContain('!lazy || seen ? children : null')
  })
})
