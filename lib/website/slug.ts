import { SITE_SLUG_MAX, SITE_SLUG_MIN } from '@/lib/config/website'
import { isValidSiteSlug } from '@/lib/validation/setup'

/*
 * Website address suggestions (Phase 10, Stage D): "श्री गणेश किराणा" → "shri-ganesh-kirana". A simple
 * Devanagari → English letters spelling (Marathi/Hindi); the owner can always change it.
 */

const CONSONANTS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'f', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh',
  ष: 'sh', स: 's', ह: 'h', ळ: 'l', क़: 'k', ख़: 'kh', ग़: 'g', ज़: 'z', ड़: 'd', ढ़: 'dh', फ़: 'f', य़: 'y',
}
const VOWELS: Record<string, string> = {
  अ: 'a', आ: 'aa', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ru', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e',
}
const SIGNS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ru', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
}
const NASAL: Record<string, string> = { 'ं': 'n', 'ँ': 'n', 'ः': 'h' }
const VIRAMA = '्'
const NUKTA = '़'

/** Devanagari letters → English letters; other characters pass through. */
export function transliterate(text: string): string {
  const chars = [...text.normalize('NFC')]
  let out = ''
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i]
    if (chars[i + 1] === NUKTA) {
      ch += NUKTA
      i++
    }
    const code = ch.codePointAt(0) ?? 0
    if (code >= 0x966 && code <= 0x96f) {
      out += String(code - 0x966)
    } else if (CONSONANTS[ch] !== undefined) {
      out += CONSONANTS[ch]
      const next = chars[i + 1]
      if (next === VIRAMA) {
        i++
      } else if (next && SIGNS[next] !== undefined) {
        out += SIGNS[next]
        i++
      } else {
        // The built-in "a", dropped at the end of a word (गणेश → ganesh, संत → sant).
        const after = chars[i + 1]
        const continues = after !== undefined && (CONSONANTS[after] !== undefined || NASAL[after] !== undefined || VOWELS[after] !== undefined)
        if (continues) out += 'a'
      }
    } else if (VOWELS[ch] !== undefined) {
      out += VOWELS[ch]
    } else if (NASAL[ch] !== undefined) {
      out += NASAL[ch]
    } else if (SIGNS[ch] !== undefined || ch === VIRAMA) {
      // A stray sign: skip it.
    } else {
      out += ch
    }
  }
  return out
}

/** Lowercase English letters, digits and single hyphens, cut at a word boundary. */
export function slugify(text: string): string {
  const base = transliterate(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (base.length <= SITE_SLUG_MAX) return base
  const cut = base.slice(0, SITE_SLUG_MAX)
  const dash = cut.lastIndexOf('-')
  return (dash >= SITE_SLUG_MIN ? cut.slice(0, dash) : cut).replace(/-+$/g, '')
}

/** Address ideas from the shop's own name (and village), valid ones only, best first. */
export function suggestSlugs(name: string, village?: string | null): string[] {
  const main = slugify(name)
  const place = village ? slugify(village) : ''
  const ideas = [main, place && `${main}-${place}`, `${main}-shop`, main && main.length < SITE_SLUG_MIN ? `${main}-dukan` : '']
  return [...new Set(ideas.map((s) => (s.length > SITE_SLUG_MAX ? slugify(s) : s)).filter((s) => s && isValidSiteSlug(s)))]
}
