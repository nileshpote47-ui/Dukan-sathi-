import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'

/*
 * Competitor features stage 14: "Review reply ला बोलून review टाकणं". The owner can read the customer's review aloud
 * instead of pasting it: the phone's own speech typing (the same microphone as Create) writes it into the review box.
 * Nothing new goes to the server: the action still receives only the box's text, stars, name and reply language.
 */

const read = (path: string) => readFileSync(path, 'utf8')
const form = read('components/review-reply/review-reply-form.tsx')
const voice = read('components/create/voice-button.tsx')
const NEW_KEYS = ['reviewReply.speakLabel', 'reviewReply.speakLanguage'] as const

describe('stage 14 words', () => {
  it('every new word is in English, Marathi and Hindi', () => {
    for (const key of NEW_KEYS) for (const lang of [en, mr, hi] as Record<string, string>[]) expect(lang[key], key).toBeTruthy()
  })
  it('the Marathi words are the approved ones', () => {
    expect(mr['reviewReply.speakLabel']).toBe('किंवा माईक दाबा आणि review मोठ्याने वाचा')
    expect(mr['reviewReply.speakLanguage']).toBe('वाचायची भाषा')
  })
})

describe('stage 14 review box', () => {
  it('reuses the Create microphone, only where the phone can turn speech into text', () => {
    expect(form).toContain("import { useSpeechSupported, VoiceButton } from '@/components/create/voice-button'")
    expect(form).toMatch(/\{speech && \(\s*<div[^>]*data-testid="review-voice"/)
    expect(voice).toMatch(/export function useSpeechSupported\(\)/)
    expect(voice).toContain('const supported = useSpeechSupported()')
  })

  it('speaks in the chosen language (the app language at first) and adds to what is already written, within the limit', () => {
    expect(form).toContain('useState<LanguageCode>(isLanguageCode(locale) ? locale : language)')
    expect(form).toContain('language={speakLang}')
    expect(form).toContain('spokenAfter.current = review.trim()')
    expect(form).toMatch(/setReview\(\(spokenAfter\.current \? `\$\{spokenAfter\.current\} \$\{heard\}` : heard\)\.slice\(0, REVIEW_TEXT_MAX\)\)/)
  })

  it('sends nothing new to the server: the action input is unchanged', () => {
    expect(form).toContain('writeReviewReplyAction({ review, stars, customerName: name, language: lang })')
    expect(form).not.toMatch(/speakLang[^\n]*writeReviewReplyAction|writeReviewReplyAction\([^)]*speakLang/)
  })
})
