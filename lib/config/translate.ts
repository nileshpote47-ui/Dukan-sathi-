/*
 * Search-word translation (owner's request, 2026-12-05): free stock photos (Pixabay) only understand English,
 * so a search typed in Marathi or Hindi is translated to English on the server first (Sarvam Translate,
 * made for Indian languages; ₹2 per 1,000 characters, a search is ~20 characters).
 * TRANSLATE_PROVIDER = sarvam | mock (unset = sarvam when SARVAM_API_KEY is set). mock is refused in production.
 */
export const TRANSLATE_PROVIDERS = ['sarvam', 'mock'] as const
export type TranslateProviderId = (typeof TRANSLATE_PROVIDERS)[number]
export const TRANSLATE_MODEL = 'mayura:v1'
export const TRANSLATE_TIMEOUT_MS = 10_000
/** The same words always translate the same way: cached for 30 days. */
export const TRANSLATE_CACHE_SECONDS = 30 * 24 * 60 * 60
/** Source language codes the translator accepts ('auto' lets it decide). */
export type TranslateSource = 'auto' | 'mr-IN' | 'hi-IN'
