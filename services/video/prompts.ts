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
  /** The look shared by every part, written by AI from the saved storyboard (English). */
  look: string
  /** What this part shows, written by AI from the part's saved scenes (English, visuals only). */
  direction: string
  /** This part's number and the reel's number of parts. */
  part: number
  parts: number
}

const quote = (value: string, max = 200) => `"""${value.replace(/"""/g, '"').trim().slice(0, max)}"""`

export const CLIP_NEGATIVE_PROMPT =
  'text, letters, words, numbers, prices, captions, subtitles, logos, watermarks, brand names, signboards with writing, distorted hands'

/**
 * One part of the reel's AI video (owner's request, 2026-12-05): an 8-second clip that plays behind the part's scenes
 * (text and voice are added on top). The direction is AI-written from the saved storyboard; the rules stay here.
 */
export function buildPartClipPrompt(input: ClipPromptInput): string {
  const setting = CATEGORY_SCENES[input.businessCategory] ?? CATEGORY_SCENES.other
  return [
    `An 8-second vertical (9:16) video for a small local shop in India: part ${input.part} of ${input.parts} of one short promotional reel. It has no words; the shop adds its own words and voice on top.`,
    `SUBJECT: ${quote(input.subject, 120)}.`,
    `SETTING: ${setting}${input.location ? ` in ${quote(input.location, 80)}` : ''}.`,
    input.look.trim() ? `LOOK (the same in every part of the reel): ${quote(input.look, 300)}` : '',
    `THIS PART: ${quote(input.direction, 700)}`,
    'CAMERA: smooth and steady; one continuous shot or two at most, no fast or shaky cuts.',
    'STYLE: realistic, bright natural light, clean and inviting, true-to-life colours.',
    '',
    'RULES:',
    '- No words, letters, numbers, prices, logos, watermarks, signs or labels anywhere in the video.',
    '- Show only generic products; no brand names or trademarks.',
    '- Do not show anything that suggests an offer, discount, award or special feature.',
    '- Respectful, family-friendly, culturally appropriate for India.',
  ]
    .filter((line, i, all) => line !== '' || all[i + 1] === 'RULES:')
    .join('\n')
}
