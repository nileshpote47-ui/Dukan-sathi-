'use server'

import { revalidatePath } from 'next/cache'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { LOGO_MAX_SIZE } from '@/lib/config/brand-kit'
import type { MessageKey } from '@/lib/i18n'
import { validateImage, type ImageProblem } from '@/lib/media/image-file'
import { allowRequest } from '@/lib/security/rate-limit'
import { saveBrandColors, setLogo } from '@/lib/services/brand-kit'
import { storeMedia } from '@/lib/services/media'
import { brandColorsSchema, logoChoiceSchema } from '@/lib/validation/brand-kit'
import { validationFailure, type ActionResult } from '@/lib/validation/result'

/*
 * My Dukaan › Brand Kit. Each action re-checks the session and works only on the owner's own
 * business (never an id from the browser); input and file bytes are checked on the server.
 */

const FILE_PROBLEMS: Record<ImageProblem, MessageKey> = {
  empty: 'media.error.notImage',
  notImage: 'media.error.notImage',
  tooLarge: 'media.error.tooLarge',
  dimensions: 'media.error.dimensions',
}

const refresh = () => {
  revalidatePath('/dashboard/my-dukaan')
  revalidatePath('/dashboard', 'layout')
}

export async function saveBrandColorsAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = brandColorsSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const result = await saveBrandColors(parsed.data)
  if (!result.ok) return result
  refresh()
  return { ok: true, message: 'brandKit.saved' }
}

/** Upload a new logo (PNG keeps a see-through background) and use it. */
export async function uploadLogoAction(formData: FormData): Promise<ActionResult> {
  await requireOnboardedBusiness()
  if (!(await allowRequest('brand_kit'))) return { ok: false, error: 'errors.rateLimited' }
  const file = formData.get('file')
  if (!(file instanceof Blob)) return { ok: false, error: 'media.error.notImage' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const checked = validateImage(bytes)
  if (!checked.ok) return { ok: false, error: FILE_PROBLEMS[checked.problem] }
  // The browser shrinks logos first; a bigger file did not come from the app.
  if (checked.info.width > LOGO_MAX_SIZE || checked.info.height > LOGO_MAX_SIZE) return { ok: false, error: 'media.error.dimensions' }

  const stored = await storeMedia({ bytes, info: checked.info, assetType: 'IMAGE', sourceType: 'UPLOAD', contentItemId: null, metadata: { kind: 'logo' } })
  if (!stored.ok || !stored.data) return stored.ok ? { ok: false, error: 'errors.saveFailed' } : stored
  const result = await setLogo(stored.data.id)
  if (!result.ok) return result
  refresh()
  revalidatePath('/dashboard/media')
  return { ok: true, message: 'brandKit.logoSaved' }
}

/** Use one of the owner's pictures as the logo, or remove the logo (the picture itself stays). */
export async function chooseLogoAction(input: unknown): Promise<ActionResult> {
  await requireOnboardedBusiness()
  const parsed = logoChoiceSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  const result = await setLogo(parsed.data.asset_id)
  if (!result.ok) return result
  refresh()
  return { ok: true, message: parsed.data.asset_id ? 'brandKit.logoSaved' : 'brandKit.logoRemoved' }
}
