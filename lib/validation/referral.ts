import { z } from 'zod'
import { normalizeReferralCode } from '@/lib/config/referral'
import { msg } from './fields'

/** "तुम्हाला कोणी सांगितलं? कोड टाका" (competitor features stage 3). The database checks the code again. */
export const referralCodeSchema = z.object({
  code: z
    .string()
    .max(30)
    .refine((value) => normalizeReferralCode(value) !== null, msg('refer.claim.invalid'))
    .transform((value) => normalizeReferralCode(value) as string),
})
