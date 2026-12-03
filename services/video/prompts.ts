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
  /** What to show in the reel's scenes, in order (owner-editable "what to show" of the saved storyboard). */
  shots: string[]
}

const quote = (value: string, max = 200) => `"""${value.replace(/"""/g, '"').trim().slice(0, max)}"""`

export const CLIP_NEGATIVE_PROMPT =
  'text, letters, words, numbers, prices, captions, subtitles, logos, watermarks, brand names, signboards with writing, distorted hands'

/** One 8-second clip for the whole reel: it plays behind the owner's scenes (text and voice are added on top). */
export function buildReelClipPrompt(input: ClipPromptInput): string {
  const setting = CATEGORY_SCENES[input.businessCategory] ?? CATEGORY_SCENES.other
  const shots = input.shots.map((s) => s.trim()).filter(Boolean)
  return [
    'An 8-second vertical (9:16) video for a small local shop in India. It plays behind a short promotional reel; the shop adds its own words and voice on top.',
    `SUBJECT: ${quote(input.subject, 120)}.`,
    `SETTING: ${setting}${input.location ? ` in ${quote(input.location, 80)}` : ''}.`,
    shots.length ? 'SHOTS, in this order, about 2 seconds each, joined by smooth transitions (owner text):' : 'SHOTS: two or three calm shots of the shop and its products, joined by smooth transitions.',
    ...shots.map((shot, i) => `${i + 1}. ${quote(shot, 200)}`),
    'CAMERA: smooth, slow camera movement (gentle push-in or pan); steady, no fast or shaky cuts.',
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
