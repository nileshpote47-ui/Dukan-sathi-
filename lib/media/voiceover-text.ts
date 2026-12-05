import type { LanguageCode } from '@/lib/config/languages'
import { detectTextLanguage, textScript } from '@/lib/utils/text-language'
import type { Storyboard } from './storyboard'

/** The owner's voiceover lines from the saved storyboard, in scene order, word for word (one line per scene). */
export function voiceoverText(storyboard: Pick<Storyboard, 'scenes'>): string {
  return storyboard.scenes
    .map((scene) => scene.voiceover_text.trim())
    .filter(Boolean)
    .join('\n')
}

/**
 * The language the voiceover is read in (owner's request, 2026-12-05): the language the owner's lines are
 * written in, so the voice picker offers and recommends voices for it. Worked out on the server from the
 * SAVED lines, never sent by the browser. When the lines do not tell, the reel's own language is used
 * (Devanagari lines in an English reel: Marathi, the app's home language).
 */
export function voiceoverLanguage(text: string, reelLanguage: LanguageCode): { language: LanguageCode; fromLines: boolean } {
  const detected = detectTextLanguage(text)
  if (detected) return { language: detected, fromLines: true }
  if (reelLanguage === 'en' && textScript(text) === 'devanagari') return { language: 'mr', fromLines: true }
  return { language: reelLanguage, fromLines: false }
}
