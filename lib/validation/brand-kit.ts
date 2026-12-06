import { z } from 'zod'
import { HEX_COLOR } from '@/lib/config/brand-kit'
import { msg } from './fields'

/** Brand Kit colours (#rrggbb). Upper-case input is accepted and stored in lower case. */
const color = z
  .string()
  .trim()
  .transform((v) => v.toLowerCase())
  .pipe(z.string().regex(HEX_COLOR, msg('brandKit.error.color')))

export const brandColorsSchema = z.object({ brand_primary_color: color, brand_accent_color: color })
export type BrandColorsInput = z.infer<typeof brandColorsSchema>

/** Use one of the owner's pictures as the logo, or remove it (null). */
export const logoChoiceSchema = z.object({ asset_id: z.uuid().nullable() })
