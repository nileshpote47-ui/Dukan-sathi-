import type { LanguageCode } from './languages'

/*
 * Reel voiceover (Phase 9, Stage 3b). The owner's own voiceover lines from the saved storyboard
 * are read aloud by an Indian-language text-to-speech model (Sarvam Bulbul).
 * VOICE_PROVIDER = sarvam | mock (unset = sarvam when SARVAM_API_KEY is set). mock is refused in production.
 */
export const VOICE_PROVIDERS = ['sarvam', 'mock'] as const
export type VoiceProviderId = (typeof VOICE_PROVIDERS)[number]
/** Model for a request without a voice-specific model (each voice names its own). */
export const DEFAULT_VOICE_MODEL = 'bulbul:v4-flash'
export const VOICE_TIMEOUT_MS = 60_000

export const VOICE_STYLES = ['reels', 'ads', 'conversational', 'narration', 'stories', 'news', 'social', 'friendly', 'classic'] as const
export type VoiceStyle = (typeof VOICE_STYLES)[number]
export type VoiceGender = 'female' | 'male'

export interface VoiceOption {
  /** Our id (stored with the voiceover). Never changes once used. */
  id: string
  /** Sarvam model and speaker id. */
  model: string
  speaker: string
  /** Shown in the picker (the provider's own speaker name). */
  name: string
  gender: VoiceGender
  style: VoiceStyle
  /** Native voices speak one language; classic voices are offered for every language. */
  language: LanguageCode | null
  /** Hidden from the picker (kept so older voiceovers still read back). */
  legacy?: boolean
  /** Shown first and marked "Recommended": one female and one male voice per language. */
  recommended?: boolean
}

const native = (language: LanguageCode, name: string, gender: VoiceGender, style: VoiceStyle, speaker: string, recommended = false): VoiceOption => ({
  id: `${language}-${name.toLowerCase()}`,
  model: 'bulbul:v4-flash',
  speaker,
  name,
  gender,
  style,
  language,
  ...(recommended ? { recommended } : {}),
})

/*
 * Native voices (owner's request, 2026-12-05): Sarvam Bulbul v4 Flash personas made for one language.
 * Male/female was checked by measuring each voice's pitch on a sample (docs/PHASE_9.md), not guessed
 * from the name. Samples for the picker: public/voices/<id>.mp3 (made once with the same voices).
 * Recommended (owner's request, 2026-12-05): per language, the female and male voice whose style suits a
 * shop reel best (reels/social where the language has one, else the friendly conversational voices).
 */
export const VOICES: readonly VoiceOption[] = [
  native('mr', 'Ishita', 'female', 'conversational', 'ishita_mr_conversational', true),
  native('mr', 'Mrunal', 'female', 'narration', 'mrunal_mr_narration'),
  native('mr', 'Neha', 'female', 'narration', 'neha_mr_narration'),
  native('mr', 'Ritu', 'female', 'narration', 'ritu_mr_narration'),
  native('mr', 'Rupali', 'female', 'stories', 'rupali_mr_stories'),
  native('mr', 'Nilesh', 'male', 'conversational', 'nilesh_mr_conversation', true),
  native('mr', 'Soham', 'male', 'narration', 'soham_mr_narration'),
  native('mr', 'Mukul', 'male', 'stories', 'mukul_mr_stories'),
  native('hi', 'Ritu', 'female', 'reels', 'ritu_hi_reels', true),
  native('hi', 'Ishita', 'female', 'ads', 'ishita_hi_ads'),
  native('hi', 'Kavya', 'female', 'conversational', 'kavya_hi_conversational'),
  native('hi', 'Shreya', 'female', 'conversational', 'shreya_hi_conversational'),
  native('hi', 'Roopa', 'female', 'conversational', 'roopa_hi_conversational'),
  native('hi', 'Sunny', 'male', 'reels', 'sunny_hi_reels', true),
  native('hi', 'Shubh', 'male', 'ads', 'shubh_hi_ads'),
  native('hi', 'Aryaman', 'male', 'ads', 'aryaman_hi_ads'),
  native('hi', 'Amit', 'male', 'conversational', 'amit_hi_conversational'),
  native('hi', 'Anand', 'male', 'news', 'anand_hi_news'),
  native('en', 'Ritu', 'female', 'reels', 'ritu_en_reels', true),
  native('en', 'Simran', 'female', 'ads', 'simran_en_ads'),
  native('en', 'Ishita', 'female', 'friendly', 'ishita_en_customer'),
  native('en', 'Roopa', 'female', 'conversational', 'roopa_en_conversational'),
  native('en', 'Sophia', 'female', 'conversational', 'sophia_en_conversational'),
  native('en', 'Shubh', 'male', 'ads', 'shubh_en_ads'),
  native('en', 'Nachiket', 'male', 'ads', 'nachiket_en_ads'),
  native('en', 'Sunny', 'male', 'social', 'sunny_en_social', true),
  native('en', 'Ojas', 'male', 'social', 'ojas_en_social'),
  native('en', 'Sarang', 'male', 'narration', 'sarang_en_narration'),
  // The first two voices (Bulbul v3, any language). Kept so existing voiceovers read back.
  { id: 'female', model: 'bulbul:v3', speaker: 'priya', name: 'Priya', gender: 'female', style: 'classic', language: null, legacy: true },
  { id: 'male', model: 'bulbul:v3', speaker: 'rahul', name: 'Rahul', gender: 'male', style: 'classic', language: null, legacy: true },
]
export type VoiceId = string
export const VOICE_IDS = VOICES.map((v) => v.id) as [VoiceId, ...VoiceId[]]

export const getVoice = (id: string): VoiceOption | undefined => VOICES.find((v) => v.id === id)

/** Voices the picker offers for this language, the recommended ones first. */
export const voicesFor = (language: LanguageCode): VoiceOption[] =>
  VOICES.filter((v) => !v.legacy && (v.language === language || v.language === null)).sort((a, b) => Number(Boolean(b.recommended)) - Number(Boolean(a.recommended)))

/** A voice may read a reel in its own language (classic voices: any language). */
export const voiceFitsLanguage = (voice: VoiceOption, language: LanguageCode) => voice.language === null || voice.language === language

/** First choice in the picker: the language's recommended female voice. */
export const defaultVoiceFor = (language: LanguageCode): VoiceId => (voicesFor(language).find((v) => v.gender === 'female') ?? voicesFor(language)[0]).id

/** Short sample of each voice for the picker (generic shop line, made once). */
export const voiceSampleUrl = (id: VoiceId) => `/voices/${id}.mp3`

/** Content language → BCP-47 code the model expects. */
export const VOICE_LANGUAGE_CODES: Record<LanguageCode, string> = { mr: 'mr-IN', hi: 'hi-IN', en: 'en-IN' }

/** The model reads up to 2,500 characters in one call; reels are far shorter. */
export const VOICEOVER_MAX_CHARS = 2400
export const VOICEOVER_MIN_CHARS = 3
export const VOICEOVER_MIME = 'audio/mpeg'
/** Stored under `<owner_id>/voiceovers/` in the private business-media bucket. */
export const VOICEOVER_FOLDER = 'voiceovers'
export const VOICEOVER_MAX_BYTES = 3_500_000
