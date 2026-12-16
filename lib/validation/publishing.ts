import { z } from 'zod'
import { CUSTOMER_BATCH_MAX, CUSTOMER_GROUP_MAX } from '@/lib/config/customers'
import { CHANNELS, OWNER_OPT_IN_SOURCES, PUBLISHING_LIMITS } from '@/lib/config/publishing'
import { isValidBirthday } from '@/lib/customers/birthdays'
import { cleanGroupName } from '@/lib/customers/groups'
import { isValidVisitDay } from '@/lib/customers/visits'
import { istDateKey } from '@/lib/utils/datetime'
import { fileCropsSchema } from './crops'
import { msg } from './fields'

/*
 * Publishing input (shared by forms and Server Actions; the server always re-validates).
 * Ownership (business, account, content, contacts) is never taken from these values:
 * the server resolves it from the session and the database checks it again.
 */

const uuid = z.uuid()

export const publishInputSchema = z.object({
  contentId: uuid,
  /** Accounts this post goes to at once; the plan's limit (billing_plans.max_accounts_per_post) is checked on the server. */
  accountIds: z
    .array(uuid)
    .min(1)
    .max(PUBLISHING_LIMITS.maxAccountsPerPostCap)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'duplicate account' }),
  mediaAssetId: uuid.nullable().optional(),
  /** Caption per channel (each channel has its own rules); WhatsApp uses its template instead. */
  captions: z.partialRecord(z.enum(CHANNELS), z.string().max(5000)),
  mode: z.enum(['now', 'schedule']),
  /** India time "YYYY-MM-DDTHH:mm" (datetime-local). */
  scheduledFor: z.string().max(20).optional(),
  allowRepeat: z.boolean().optional(),
  confirm: z.literal(true, { error: msg('publishing.validation.confirm') }),
  whatsapp: z
    .object({
      templateName: z.string().min(1).max(512),
      language: z.string().min(2).max(15),
      params: z.array(z.string().max(200)).max(PUBLISHING_LIMITS.whatsappMaxParams),
      contactIds: z.array(uuid).min(1).max(PUBLISHING_LIMITS.whatsappMaxRecipients),
    })
    .optional(),
})
export type PublishInput = z.infer<typeof publishInputSchema>

/** Indian mobile numbers by default; full international numbers with a leading +. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-().]/g, '')
  if (/^\+[1-9]\d{7,14}$/.test(digits)) return digits
  if (/^(0|91)?[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(-10)}`
  return null
}

/*
 * A customer's birthday as the two pickers send it (competitor features stage 4): month and day as text, both empty
 * for "not known". Checked again by the database (whatsapp_contacts_birthday_*).
 */
const birthdayPart = z
  .string()
  .trim()
  .regex(/^\d{0,2}$/, msg('customers.bday.invalid'))
  .optional()

/** The saved birthday, or null when the owner left both pickers empty. Call only on parsed input. */
export function parseBirthday(input: { birthdayMonth?: string; birthdayDay?: string }): { month: number; day: number } | null {
  if (!input.birthdayMonth || !input.birthdayDay) return null
  return { month: Number(input.birthdayMonth), day: Number(input.birthdayDay) }
}

function checkBirthday(value: { birthdayMonth?: string; birthdayDay?: string }, ctx: z.RefinementCtx) {
  const month = value.birthdayMonth ?? ''
  const day = value.birthdayDay ?? ''
  if (!month && !day) return
  if (!month || !day) {
    ctx.addIssue({ code: 'custom', path: [month ? 'birthdayDay' : 'birthdayMonth'], message: msg('customers.bday.both') })
    return
  }
  if (!isValidBirthday(Number(month), Number(day))) ctx.addIssue({ code: 'custom', path: ['birthdayDay'], message: msg('customers.bday.invalid') })
}

const contactName = z.string().trim().min(1, msg('validation.required')).max(80, msg('validation.tooLong', { max: 80 }))

/**
 * A customer's group (competitor features stage 21): the owner's own words, '' = no group. Spaces are tidied on the
 * server (cleanGroupName) exactly as the database checks them; the length is counted after tidying.
 */
const groupName = z
  .string()
  .max(200)
  .refine((v) => [...cleanGroupName(v)].length <= CUSTOMER_GROUP_MAX, msg('validation.tooLong', { max: CUSTOMER_GROUP_MAX }))
const customerGroup = groupName.optional()
const requiredGroup = groupName.refine((v) => cleanGroupName(v).length > 0, msg('validation.required'))

export const contactInputSchema = z
  .object({
    name: contactName,
    phone: z
      .string()
      .trim()
      .max(20)
      .refine((v) => normalizePhone(v) !== null, msg('publishing.contacts.invalidPhone')),
    optInSource: z.enum(OWNER_OPT_IN_SOURCES),
    consent: z.literal(true, { error: msg('publishing.contacts.consentRequired') }),
    birthdayMonth: birthdayPart,
    birthdayDay: birthdayPart,
    group: customerGroup,
  })
  .superRefine(checkBirthday)
export type ContactInput = z.infer<typeof contactInputSchema>

/*
 * A customer's last visit (competitor features stage 28): '' = not noted, else "YYYY-MM-DD" from LAST_VISIT_EARLIEST
 * until today, India time (checked again by the database). Left out = not changed.
 */
const lastVisitDay = z
  .string()
  .trim()
  .refine((v) => v === '' || isValidVisitDay(v, istDateKey(new Date())), msg('customers.visit.invalid'))
  .optional()

/**
 * Changing a customer's name or birthday (stage 4), group (stage 21) or last visit (stage 28) on "माझे ग्राहक". The
 * number never changes.
 */
export const contactUpdateSchema = z
  .object({
    id: uuid,
    name: contactName,
    birthdayMonth: birthdayPart,
    birthdayDay: birthdayPart,
    group: customerGroup,
    lastVisit: lastVisitDay,
  })
  .superRefine(checkBirthday)
export type ContactUpdateInput = z.infer<typeof contactUpdateSchema>

/**
 * Many customers at once, picked from the phone's contacts (competitor features stage 3): one consent tick and one
 * "how they agreed" for the whole list, which the owner confirms. Numbers are checked again on the server.
 */
export const contactBatchSchema = z.object({
  customers: z
    .array(
      z.object({
        name: z.string().trim().min(1, msg('validation.required')).max(80, msg('validation.tooLong', { max: 80 })),
        phone: z
          .string()
          .trim()
          .max(20)
          .refine((v) => normalizePhone(v) !== null, msg('publishing.contacts.invalidPhone')),
      }),
    )
    .min(1)
    .max(CUSTOMER_BATCH_MAX),
  optInSource: z.enum(OWNER_OPT_IN_SOURCES),
  consent: z.literal(true, { error: msg('publishing.contacts.consentRequired') }),
  /** Stage 21: one group for the newly added customers ('' = none). */
  group: customerGroup,
})
export type ContactBatchInput = z.infer<typeof contactBatchSchema>

/**
 * Customers added from a file (competitor features stage 22): like a batch picked from the phone (one consent tick and
 * one "how they agreed" for the whole list, CUSTOMER_BATCH_MAX at a time), but each customer may bring its own group
 * and birthday from the file. Numbers, groups and birthdays are checked again on the server and by the database.
 */
export const contactImportSchema = z.object({
  customers: z
    .array(
      z
        .object({
          name: z.string().trim().min(1, msg('validation.required')).max(80, msg('validation.tooLong', { max: 80 })),
          phone: z
            .string()
            .trim()
            .max(20)
            .refine((v) => normalizePhone(v) !== null, msg('publishing.contacts.invalidPhone')),
          group: customerGroup,
          birthdayMonth: birthdayPart,
          birthdayDay: birthdayPart,
          /** Competitor features stage 28: the last visit from the file ('' or left out = none). */
          lastVisit: lastVisitDay,
          /** Competitor features stage 31: the customer's crops from the file (left out = none). */
          crops: fileCropsSchema.optional(),
        })
        .superRefine(checkBirthday),
    )
    .min(1)
    .max(CUSTOMER_BATCH_MAX),
  optInSource: z.enum(OWNER_OPT_IN_SOURCES),
  consent: z.literal(true, { error: msg('publishing.contacts.consentRequired') }),
})
export type ContactImportInput = z.infer<typeof contactImportSchema>

/** Renaming one of the shop's customer groups (stage 21); a name the shop already has joins the two groups. */
export const groupRenameSchema = z.object({ from: requiredGroup, to: requiredGroup })
export type GroupRenameInput = z.infer<typeof groupRenameSchema>

/** Removing a group (stage 21): its customers stay in the list, without a group. */
export const groupRemoveSchema = z.object({ name: requiredGroup })

export const whatsappSignupSchema = z.object({
  code: z.string().min(4).max(2000),
  wabaId: z.string().regex(/^\d{5,30}$/),
  phoneNumberId: z.string().regex(/^\d{5,30}$/),
})

export const idSchema = uuid
