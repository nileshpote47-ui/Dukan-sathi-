import { z } from 'zod'
import { CROP_KINDS, CROP_STEP_DAY_MAX, CROPS_PER_CUSTOMER_MAX, CROP_STEP_TEXT_MAX, CROP_STEP_TEXT_MIN } from '@/lib/config/crops'
import { cleanStepLine, isValidSowingDay } from '@/lib/customers/crops'
import { istDateKey } from '@/lib/utils/datetime'
import { msg } from './messages'

/*
 * Farmers' crops and the shop's crop reminder plan (competitor features stage 29). Checked again on the server and
 * mirrored by the database checks (crop list, 2020 to today, day 1–365, one line of 3–200 letters).
 */

const crop = z.enum(CROP_KINDS, msg('crops.add.cropRequired'))

/** A sowing or planting day from 2020 until today (India time). */
const sownOn = z
  .string(msg('crops.add.dayInvalid'))
  .trim()
  .refine((day) => isValidSowingDay(day, istDateKey(new Date())), msg('crops.add.dayInvalid'))

/** A crop noted for one of the owner's customers, sown or planted on a day from 2020 until today (India time). */
export const cropAddSchema = z.object({
  contactId: z.uuid(msg('crops.add.customerRequired')),
  crop,
  sownOn,
})

/**
 * Competitor features stage 31: the crops a NEW customer brings from the owner's customer file (at most
 * CROPS_PER_CUSTOMER_MAX, the database trigger), checked again here; the same crop on the same day once.
 */
export const fileCropsSchema = z
  .array(z.object({ crop, sownOn }))
  .max(CROPS_PER_CUSTOMER_MAX, msg('crops.add.tooMany'))
  .refine((crops) => new Set(crops.map((c) => `${c.crop} ${c.sownOn}`)).size === crops.length, msg('crops.add.duplicate'))
export type CropAddInput = z.infer<typeof cropAddSchema>

export const cropIdSchema = z.object({ id: z.uuid() })

const stepDay = z.coerce
  .number(msg('crops.plan.dayInvalid', { max: CROP_STEP_DAY_MAX }))
  .int(msg('crops.plan.dayInvalid', { max: CROP_STEP_DAY_MAX }))
  .min(1, msg('crops.plan.dayInvalid', { max: CROP_STEP_DAY_MAX }))
  .max(CROP_STEP_DAY_MAX, msg('crops.plan.dayInvalid', { max: CROP_STEP_DAY_MAX }))

/** The owner's own words, tidied to one line exactly as they are saved. */
const stepLine = z
  .string(msg('validation.required'))
  .transform(cleanStepLine)
  .pipe(
    z
      .string()
      .min(1, msg('validation.required'))
      .min(CROP_STEP_TEXT_MIN, msg('validation.tooShort', { min: CROP_STEP_TEXT_MIN }))
      .max(CROP_STEP_TEXT_MAX, msg('validation.tooLong', { max: CROP_STEP_TEXT_MAX })),
  )

/** A reminder in the shop's plan: for this crop, this many days after sowing, this line of the owner's. */
export const cropStepSchema = z.object({ crop, dayAfter: stepDay, message: stepLine })
export type CropStepInput = z.infer<typeof cropStepSchema>

/** A reminder changed: its day or its line (the crop stays). */
export const cropStepUpdateSchema = z.object({ id: z.uuid(), dayAfter: stepDay, message: stepLine })
export type CropStepUpdateInput = z.infer<typeof cropStepUpdateSchema>
