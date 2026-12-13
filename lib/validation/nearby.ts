import { z } from 'zod'
import { isPlaceId } from '@/lib/nearby/compare'

/** "हे माझं दुकान" (competitor features stage 8): a Google place ID from the owner's search, or null to forget it. */
export const chooseShopSchema = z.object({
  placeId: z.string().refine(isPlaceId, 'errors.validation').nullable(),
})
export type ChooseShopValues = z.infer<typeof chooseShopSchema>
