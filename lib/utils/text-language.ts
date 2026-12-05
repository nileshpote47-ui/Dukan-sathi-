import type { LanguageCode } from '@/lib/config/languages'

/*
 * Which of our languages is a short text written in? (Owner's request, 2026-12-05: recommend voices for
 * the language of the owner's own voiceover lines.) Pure and local: no service, no AI, nothing sent anywhere.
 *
 * - Devanagari → Marathi or Hindi, by common words and letters that only one of them uses (ळ, ॲ, साठी,
 *   मध्ये, आहे… vs है, में, और, nukta letters such as ज़/फ़…). English words inside Devanagari lines are
 *   normal ("Diwali offer आजच भेट द्या") and native Marathi/Hindi voices read them, so Devanagari wins as
 *   soon as it is a real part of the text.
 * - Latin letters only → English.
 * - Returns null when it cannot tell (too short, or Devanagari without a clear Marathi/Hindi sign).
 */

const MARATHI_WORDS = new Set([
  'आहे', 'आहेत', 'आहोत', 'आणि', 'नाही', 'नाहीत', 'करा', 'द्या', 'घ्या', 'फक्त', 'पण', 'होईल', 'आम्ही', 'तुम्ही',
  'आमच्या', 'आमचे', 'आमची', 'आमचा', 'तुमच्या', 'तुमचे', 'तुमची', 'तुमचा', 'आपल्या', 'आजच', 'लगेच', 'येथे', 'इथे',
  'खूप', 'किंमत', 'करून', 'घेऊन', 'येऊन', 'मिळवा',
])
const MARATHI_ENDINGS = ['च्या', 'साठी', 'मध्ये', 'ांना', 'ांचा', 'ांची', 'ांचे', 'ाचा', 'ाची', 'ाचे', 'ातील']

const HINDI_WORDS = new Set([
  'है', 'हैं', 'था', 'थी', 'थे', 'और', 'नहीं', 'में', 'से', 'के', 'की', 'का', 'को', 'पर', 'लिए', 'भी', 'कि',
  'हम', 'हमारे', 'हमारी', 'हमारा', 'आप', 'आपके', 'आपकी', 'आपका', 'सिर्फ', 'बहुत', 'यहाँ', 'यहां', 'वहाँ', 'सबसे',
  'अभी', 'गया', 'गई', 'गए', 'रहा', 'रही', 'रहे', 'करें', 'देखें', 'आइए', 'आएं', 'आएँ', 'कीजिए', 'लीजिए', 'जरूर',
  'कीमत', 'मिलेगा', 'मिलेगी', 'मिलेंगे', 'वाला', 'वाली', 'वाले', 'साथ',
])
const HINDI_ENDINGS = ['िए', 'ेंगे', 'ेगा', 'ेगी']

/** Letters only Marathi uses in everyday writing: ळ (LLA) and ॲ (candra A). */
const MARATHI_LETTERS = /[ळॲ]/
/** Nukta (ज़, फ़, ड़…): Hindi spelling, not Marathi. NFC keeps it as a separate mark. */
const NUKTA = '़'

const DEVANAGARI_WORD = /[ऀ-ॣॱ-ॿ‌‍]+/g
const DEVANAGARI_CHAR = /[ऀ-ॣॱ-ॿ]/g
const LATIN_CHAR = /[A-Za-z]/g

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0

export type TextScript = 'devanagari' | 'latin' | null

/** The script most of the text is written in (Devanagari counts once it is a real part of the text). */
export function textScript(text: string): TextScript {
  const devanagari = count(text, DEVANAGARI_CHAR)
  const latin = count(text, LATIN_CHAR)
  if (devanagari >= 3 && devanagari * 4 >= latin) return 'devanagari'
  if (latin >= 3) return 'latin'
  return null
}

/** Marathi vs Hindi points for Devanagari text. */
export function marathiHindiScore(text: string): { mr: number; hi: number } {
  let mr = 0
  let hi = 0
  for (const raw of text.normalize('NFC').match(DEVANAGARI_WORD) ?? []) {
    const word = raw.replace(/[‌‍]/g, '')
    if (MARATHI_LETTERS.test(word)) mr += 2
    if (word.includes(NUKTA)) hi += 1
    const plain = word.replaceAll(NUKTA, '')
    if (MARATHI_WORDS.has(plain)) mr += 1
    else if (HINDI_WORDS.has(plain)) hi += 1
    else if (MARATHI_ENDINGS.some((end) => plain.length > end.length && plain.endsWith(end))) mr += 1
    else if (HINDI_ENDINGS.some((end) => plain.length > end.length && plain.endsWith(end))) hi += 1
  }
  return { mr, hi }
}

/** The language a text is written in, or null when it cannot tell. */
export function detectTextLanguage(text: string): LanguageCode | null {
  const script = textScript(text)
  if (script === 'latin') return 'en'
  if (script !== 'devanagari') return null
  const { mr, hi } = marathiHindiScore(text)
  if (mr > hi) return 'mr'
  if (hi > mr) return 'hi'
  return null
}
