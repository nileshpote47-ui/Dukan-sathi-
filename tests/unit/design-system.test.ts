import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { buttonVariants } from '@/components/ui/button'
import { chipVariants } from '@/components/ui/chip'
import { StatusBadge } from '@/components/ui/status-badge'
import { StepHeader } from '@/components/ui/step-screen'
import { formatSlotTime } from '@/lib/calendar/slots'
import { isSetupStatus, SETUP_STATUSES, SETUP_STATUS_TONES } from '@/lib/config/setup'
import { localizeTemplate, templateName } from '@/lib/content/template-text'
import { getMessages, getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { mr } from '@/lib/i18n/messages/mr'
import { hi } from '@/lib/i18n/messages/hi'
import { formatDate, formatDateTime, formatTime, intlLocale } from '@/lib/utils/datetime'

// Phase 10, Stage B: the simple design system and the audit fixes it carries.

describe('times read naturally in Marathi and Hindi (no "PM")', () => {
  const evening = '2026-12-08T13:30:00Z' // 7:00 pm in India

  it('Marathi says संध्याकाळ, Hindi says शाम, English keeps am/pm', () => {
    expect(formatTime(evening, 'mr-IN')).toContain('संध्याकाळ')
    expect(formatTime(evening, 'hi-IN')).toContain('शाम')
    expect(formatTime(evening, 'en-IN').toLowerCase()).toContain('pm')
    for (const locale of ['mr-IN', 'hi-IN']) {
      expect(formatTime(evening, locale)).not.toMatch(/AM|PM/i)
      expect(formatDateTime(evening, locale)).not.toMatch(/AM|PM/i)
    }
  })

  it('weekly posting slots too', () => {
    expect(formatSlotTime('19:00', 'mr-IN')).toContain('संध्याकाळ')
    expect(formatSlotTime('09:00', 'mr-IN')).toContain('सकाळ')
    expect(formatSlotTime('19:00', 'mr-IN')).not.toMatch(/PM/i)
  })

  it('dates are written in the reader’s language, not as 2026-11-22', () => {
    const date = formatDate('2026-11-22T12:00:00+05:30', intlLocale('mr'))
    expect(date).not.toContain('2026-11-22')
    expect(date).toMatch(/नोव्हें/)
  })
})

describe('templates show in the owner’s language', () => {
  const row = { slug: 'grocery-weekend-offer', name: 'Weekend offer', description: 'English description', default_cta: 'Visit today' }

  it('uses the translation when there is one, else the stored English', () => {
    const slug = Object.keys(mr).find((key) => /^template\..+\.name$/.test(key))!.split('.')[1]
    const translated = localizeTemplate(getMessages('mr'), { ...row, slug })
    expect(translated.name).toBe(mr[`template.${slug}.name` as keyof typeof mr])
    expect(translated.name).not.toBe(row.name)
    expect(templateName(getMessages('mr'), { slug: 'not-a-template', name: 'Stored name' })).toBe('Stored name')
  })

  it('keeps a missing call to action missing', () => {
    expect(localizeTemplate(getMessages('mr'), { ...row, default_cta: null }).default_cta).toBeNull()
  })
})

describe('setup statuses', () => {
  it('every status has a colour and a translated label', () => {
    for (const status of SETUP_STATUSES) {
      expect(SETUP_STATUS_TONES[status]).toBeTruthy()
      expect(isSetupStatus(status)).toBe(true)
      for (const messages of [en, mr, hi]) expect(messages[`setup.status.${status}` as keyof typeof messages]).toBeTruthy()
    }
    expect(isSetupStatus('SOMETHING_ELSE')).toBe(false)
  })

  it('the badge carries its words, not just a colour', () => {
    const label = getTranslator('mr')('setup.status.YOUR_TURN')
    const html = renderToStaticMarkup(createElement(StatusBadge, { status: 'YOUR_TURN', label }))
    expect(html).toContain(label)
    expect(html).toContain('data-status="YOUR_TURN"')
  })
})

describe('touch targets are at least 44 px', () => {
  const big = /(min-h-1[1-9]|size-1[1-9]|h-1[1-9])\b/

  it('every button size', () => {
    for (const size of ['sm', 'md', 'lg', 'xl', 'icon'] as const) expect(buttonVariants({ size })).toMatch(big)
  })

  it('chips', () => {
    expect(chipVariants({ selected: false })).toMatch(big)
    expect(chipVariants({ selected: true })).toMatch(big)
  })
})

describe('step screen', () => {
  it('shows "पायरी x / y" and the question as the page heading', () => {
    const t = getTranslator('mr')
    const html = renderToStaticMarkup(createElement(StepHeader, { current: 2, total: 5, stepLabel: t('common.stepOf', { current: 2, total: 5 }), title: 'दुकानाचं नाव काय?' }))
    expect(html).toContain('पायरी 2 / 5')
    expect(html).toMatch(/<h1[^>]*>दुकानाचं नाव काय\?<\/h1>/)
  })
})

describe('plain words on Marathi screens', () => {
  // The ELI10 word table (docs/PHASE_10.md): these English or transliterated words are replaced everywhere.
  const jargon = ['कंटेंट', 'ड्राफ्ट', 'स्टोरीबोर्ड', 'व्हॉइसओव्हर', 'कॅरोसेल', 'ऑटोपायलट', 'opt-in']

  it.each(jargon)('no Marathi string says %s', (word) => {
    expect(Object.entries(mr).filter(([, value]) => value.includes(word)).map(([key]) => key)).toEqual([])
  })

  it('no Hindi string says कंटेंट, ड्राफ़्ट or स्टोरीबोर्ड', () => {
    const words = ['कंटेंट', 'ड्राफ्ट', 'ड्राफ़्ट', 'स्टोरीबोर्ड', 'वॉइसओवर', 'कैरोसेल', 'ऑटोपायलट']
    expect(Object.entries(hi).filter(([, value]) => words.some((word) => value.includes(word))).map(([key]) => key)).toEqual([])
  })
})
