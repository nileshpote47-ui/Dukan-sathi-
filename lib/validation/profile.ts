import { z } from 'zod'
import { normalizeUpiId } from '@/lib/ready/upi'
import { OFFERING_KINDS, OFFERING_NAME_MAX, OFFERING_NAME_MIN, OFFERING_PRICE_MAX, OFFERINGS_MAX } from '@/lib/config/offerings'
import { WEEKDAYS } from '@/lib/config/opening-hours'
import { language, msg, optionalPhone, requiredPhone, requiredText } from './fields'

/*
 * The Lite business profile, one question per screen (Phase 10, Stage C). Every step is checked again here on
 * the server. Name, category and address reuse the sign-up rules (lib/validation/business.ts).
 */

export const profileContactSchema = z.object({
  phone: requiredPhone,
  whatsapp_number: optionalPhone,
})

export const profileLanguageSchema = z.object({ language })

/** The owner's own words; "लिहायला मदत करा" tidies them, it never writes from nothing. */
export const profileDescriptionSchema = z.object({ description: requiredText(10, 1000) })

const TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/

const daySchema = z
  .object({ open: z.string().regex(TIME, msg('validation.time')), close: z.string().regex(TIME, msg('validation.time')) })
  .strict()
  .refine((d) => d.close > d.open, { message: msg('profile.hours.closeAfterOpen'), path: ['close'] })
  .nullable()

/** All seven days; null = closed. Same shape as the database check (is_valid_weekly_hours). */
export const weeklyHoursSchema = z.object(Object.fromEntries(WEEKDAYS.map((day) => [day, daySchema])) as Record<(typeof WEEKDAYS)[number], typeof daySchema>).strict()
export type WeeklyHours = z.output<typeof weeklyHoursSchema>

export const offeringSchema = z.object({
  name: requiredText(OFFERING_NAME_MIN, OFFERING_NAME_MAX),
  kind: z.enum(OFFERING_KINDS, msg('validation.required')),
  /** In the owner's own words ("₹40 / किलो"); empty = no price shown. */
  price_text: z
    .string()
    .max(OFFERING_PRICE_MAX, msg('validation.tooLong', { max: OFFERING_PRICE_MAX }))
    .transform((v) => v.trim() || null)
    .nullish()
    .transform((v) => v ?? null),
  photo_asset_id: z.uuid().nullish().transform((v) => v ?? null),
})
export type OfferingInput = z.input<typeof offeringSchema>
export type OfferingValues = z.output<typeof offeringSchema>

export const offeringIdSchema = z.uuid()

/**
 * New prices typed on the rate card ("दरपत्रक", competitor features stage 2): saved to the shop's own products and
 * services (owner's decision 2026-12-12), in the owner's own words like everywhere else; empty = no price.
 */
export const offeringPricesSchema = z
  .array(z.object({ id: z.uuid(), price_text: offeringSchema.shape.price_text }).strict())
  .min(1)
  .max(OFFERINGS_MAX)
export type OfferingPrices = z.output<typeof offeringPricesSchema>

/**
 * The shop's UPI ID for the counter QR (competitor features stage 3). Spaces are removed and letters made small; an
 * empty box removes the saved ID. The database checks the same rule (businesses_upi_id_format).
 */
export const upiIdSchema = z.object({
  upiId: z
    .string()
    .max(120)
    .transform((value) => value.replace(/\s+/g, '').toLowerCase())
    .refine((value) => value === '' || normalizeUpiId(value) !== null, msg('ready.upi.invalid')),
})
export type UpiIdInput = z.infer<typeof upiIdSchema>

