import { z } from 'zod'
import { BUSINESS_CATEGORIES } from '@/lib/config/categories'
import { LANGUAGE_CODES } from '@/lib/config/languages'
import { msg } from './messages'

// Message helpers live in a file without zod, so browser screens that only show errors stay small (stage 13).
export { decodeMessage, msg } from './messages'

export const PHONE_PATTERN = /^\+?[0-9]{10,15}$/
export const PINCODE_PATTERN = /^[1-9][0-9]{5}$/

/** "98765 43210", "+91-98765-43210" → "9876543210" / "+919876543210" */
export const normalizePhone = (value: string) => value.replace(/[\s\-()]/g, '')

const emptyToNull = (value: string) => (value === '' ? null : value)

export const requiredText = (min: number, max: number) =>
  z
    .string(msg('validation.required'))
    .trim()
    .min(1, msg('validation.required'))
    .min(min, msg('validation.tooShort', { min }))
    .max(max, msg('validation.tooLong', { max }))

export const optionalText = (max: number) =>
  z.string().trim().max(max, msg('validation.tooLong', { max })).transform(emptyToNull)

export const requiredPhone = z
  .string(msg('validation.required'))
  .transform(normalizePhone)
  .pipe(z.string().min(1, msg('validation.required')).regex(PHONE_PATTERN, msg('validation.phone')))

export const optionalPhone = z
  .string()
  .transform(normalizePhone)
  .pipe(z.union([z.literal(''), z.string().regex(PHONE_PATTERN, msg('validation.phone'))]))
  .transform(emptyToNull)

export const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.union([z.literal(''), z.email(msg('validation.email')).max(254, msg('validation.tooLong', { max: 254 }))]))
  .transform(emptyToNull)

export const optionalPincode = z
  .string()
  .trim()
  .pipe(z.union([z.literal(''), z.string().regex(PINCODE_PATTERN, msg('validation.pincode'))]))
  .transform(emptyToNull)

export const optionalUrl = z
  .string()
  .trim()
  .pipe(
    z.union([
      z.literal(''),
      z
        .url({ protocol: /^https?$/, error: msg('validation.url') })
        .max(500, msg('validation.tooLong', { max: 500 })),
    ]),
  )
  .transform(emptyToNull)

export const category = z.enum(BUSINESS_CATEGORIES, msg('validation.category'))

export const language = z.enum(LANGUAGE_CODES, msg('validation.language'))
