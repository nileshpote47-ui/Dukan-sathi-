import { CATEGORY_SCENES } from '@/services/media/prompts'

/*
 * The only place AI video (Veo) prompts are written. Like pictures, a clip shows VISUALS only: the owner's text,
 * prices and voice are added by the reel maker on top, so the clip can never show an invented offer, price or claim.
 */

export interface ClipPromptInput {
  businessCategory: string
  location: string | null
  /** The reel's product or title (owner text). */
  subject: string
  /** The scene's visual direction (owner-editable). */
  visual: string | null
}

const quote = (value: string, max = 200) => `"""${value.replace(/"""/g, '"').trim().slice(0, max)}"""`

export const CLIP_NEGATIVE_PROMPT =
  'text, letters, words, numbers, prices, captions, subtitles, logos, watermarks, brand names, signboards with writing, distorted hands'

export function buildClipPrompt(input: ClipPromptInput): string {
  const setting = CATEGORY_SCENES[input.businessCategory] ?? CATEGORY_SCENES.other
  return [
    'An 8-second vertical (9:16) video clip for a small local shop in India, to be used as the background of one reel scene.',
    `SUBJECT: ${quote(input.subject, 120)}.`,
    input.visual?.trim() ? `SCENE DIRECTION (owner text): ${quote(input.visual, 200)}` : '',
    `SETTING: ${setting}${input.location ? ` in ${quote(input.location, 80)}` : ''}.`,
    'CAMERA: one smooth, slow camera movement (gentle push-in or pan); steady, no fast cuts.',
    'STYLE: realistic, bright natural light, clean and inviting, true-to-life colours.',
    '',
    'RULES:',
    '- No words, letters, numbers, prices, logos, watermarks, signs or labels anywhere in the video.',
    '- Show only generic products; no brand names or trademarks.',
    '- Do not show anything the owner did not mention: no discounts, awards or special features.',
    '- Respectful, family-friendly, culturally appropriate for India.',
  ]
    .filter((line, i, all) => line !== '' || all[i + 1] === 'RULES:')
    .join('\n')
}
