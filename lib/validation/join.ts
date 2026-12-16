import { z } from 'zod'
import { normalizeIndianMobile } from '@/lib/auth/phone'
import { cleanJoinName, JOIN_NAME_MAX, normalizeJoinCode } from '@/lib/config/join'

/*
 * The customer's yes on the shop's join page (competitor features stage 33). Checked again by customer_join().
 * `website` is a hidden field people never see or fill; anything in it marks a script (answered as if it joined,
 * nothing saved).
 */
export const joinShopSchema = z.object({
  code: z.string().max(40).transform((value, ctx) => {
    const code = normalizeJoinCode(value)
    if (!code) {
      ctx.addIssue({ code: 'custom', message: 'invalid' })
      return z.NEVER
    }
    return code
  }),
  phone: z.string().max(30).transform((value, ctx) => {
    const phone = normalizeIndianMobile(value)
    if (!phone) {
      ctx.addIssue({ code: 'custom', message: 'bad_phone' })
      return z.NEVER
    }
    return phone
  }),
  name: z
    .string()
    .max(400)
    .optional()
    .transform((value) => cleanJoinName(value))
    .refine((value) => value.length <= JOIN_NAME_MAX, { message: 'bad_name' }),
  website: z.string().max(400).optional(),
})
export type JoinShopInput = z.infer<typeof joinShopSchema>
