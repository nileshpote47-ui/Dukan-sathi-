import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { READY_TOOLS, readyToolPath } from '@/lib/config/ready'
import { LOG_OUT_PREFIXES } from '@/lib/drafts/store'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { reviewMessage } from '@/lib/ready/facts'
import { REVIEW_SENT_KEY, reviewSendLink } from '@/lib/ready/review-ask'

/*
 * Competitor features, stage 23 (from the owner's report 2026-12-15, features 12 and 38): "Google review मागा, एका
 * टॅपने". The saved review link goes one customer at a time from the owner's own WhatsApp (wa.me): to the customer at
 * the counter by a typed number (never stored) and to the customers in "माझे ग्राहक" who still want messages. Google's
 * rule: every customer is asked the same way, never only happy customers, never anything in return.
 */

const LINK = 'https://g.page/r/abc/review'

describe('reviewSendLink', () => {
  const text = reviewMessage(getTranslator('mr'), 'श्री गणेश किराणा', LINK)

  it('opens WhatsApp for any way an Indian mobile is typed', () => {
    for (const typed of ['98765 43210', '+91 98765-43210', '09876543210', '919876543210', ' 9876543210 ']) {
      const link = reviewSendLink(typed, text)
      expect(link).not.toBeNull()
      expect(link!.startsWith('https://wa.me/919876543210?text=')).toBe(true)
      expect(decodeURIComponent(link!.split('?text=')[1])).toBe(text)
    }
  })

  it('gives no link for a number that is not an Indian mobile, or without a message', () => {
    for (const typed of ['', '12345', '5876543210', '98765 4321', '+1 415 555 0100', 'abc']) {
      expect(reviewSendLink(typed, text)).toBeNull()
    }
    expect(reviewSendLink('9876543210', '   ')).toBeNull()
  })

  it('sends the message with the review link as the owner left it', () => {
    const link = reviewSendLink('9876543210', `  ${text}\n `)!
    expect(decodeURIComponent(link.split('?text=')[1])).toBe(text)
    expect(decodeURIComponent(link)).toContain(LINK)
  })
})

describe("Google's rule: ask every customer the same way", () => {
  const gating = /happy|satisf|if you liked|liked our|good review|5[- ]?star|five star|समाधानी|खूश|आवडली|ख़ुश|खुश|पसंद आई|अच्छे रिव्यू|चांगले review/i
  const askKeys = ['ready.review.help', 'ready.review.message', 'ready.review.stepHelp', 'ready.review.desc', 'nearby.compare.tipMessage'] as const

  it('never asks only happy customers or only for good reviews, in any language', () => {
    for (const words of [en, mr, hi]) {
      for (const key of askKeys) {
        expect(words[key], key).toBeTruthy()
        expect(words[key], key).not.toMatch(gating)
      }
    }
  })

  it('the message itself asks for the experience, with the shop and the link, in every language', () => {
    for (const lang of ['en', 'mr', 'hi'] as const) {
      const text = reviewMessage(getTranslator(lang), '  Shree Ganesh Kirana ', LINK)
      expect(text).toContain('Shree Ganesh Kirana')
      expect(text).toContain(LINK)
      expect(text).not.toMatch(gating)
      expect(text).not.toMatch(/discount|offer|free|gift|सूट|ऑफर|मोफत|भेट|छूट|मुफ़्त|उपहार/i)
    }
  })

  it('tells the owner the rule on the page', () => {
    expect(en['ready.review.rule']).toMatch(/same way/)
    expect(en['ready.review.rule']).toMatch(/do not give anything/)
    expect(mr['ready.review.rule']).toContain('सारखंच')
    expect(hi['ready.review.rule']).toContain('एक जैसे')
  })

  it('has every new word in Marathi and Hindi', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('ready.review.') || k.startsWith('customers.review.'))
    expect(keys.length).toBeGreaterThanOrEqual(20)
    for (const key of keys) {
      expect(mr[key as keyof typeof mr], key).toBeTruthy()
      expect(hi[key as keyof typeof hi], key).toBeTruthy()
    }
  })
})

describe('where it lives and what it never does', () => {
  it('is the review ready tool, linked from "माझे ग्राहक"', () => {
    expect(READY_TOOLS).toContain('review')
    expect(readyToolPath('review')).toBe('/dashboard/ready/review')
    const customers = readFileSync('app/dashboard/customers/page.tsx', 'utf8')
    expect(customers).toContain("readyToolPath('review')")
    expect(customers).toContain("t('customers.review.cardTitle')")
  })

  it('forgets the "sent" ticks on Log out', () => {
    expect(REVIEW_SENT_KEY).toBe('ds-review-sent')
    expect(LOG_OUT_PREFIXES).toContain(REVIEW_SENT_KEY)
  })

  it('only customers who still want messages get a send button; nothing is stored, no AI, no credit', () => {
    const page = readFileSync('app/dashboard/ready/review/page.tsx', 'utf8')
    const component = readFileSync('components/ready/review-message.tsx', 'utf8')
    const lib = readFileSync('lib/ready/review-ask.ts', 'utf8')
    expect(page).toContain('requireOnboardedBusiness()')
    expect(page).toContain('.filter((c) => !c.opted_out_at)')
    for (const source of [page, component, lib]) {
      expect(source).not.toMatch(/services\/ai|generateMarketingContent|withUsage|reserveUsage|use server|\.insert\(|\.update\(|\.rpc\(|fetch\(/)
    }
    // The typed number lives only in the open page; it is never written to the phone's storage.
    expect(component).not.toMatch(/writeStored\(|localStorage|sessionStorage|useDraft/)
  })

  it('the setup step keeps the plain message without the customer list', () => {
    const step = readFileSync('app/dashboard/setup/[step]/page.tsx', 'utf8')
    expect(step).toContain('<ReviewMessage initial={reviewText(link)} />')
    expect(step).not.toMatch(/happy customers/)
  })
})
