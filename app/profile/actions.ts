'use server'

import { claimReferralFromCookie } from '@/lib/services/referral'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getBusiness, getProfile, requireUser } from '@/lib/auth/dal'
import { withUsage } from '@/lib/billing/usage'
import { LOGO_MAX_SIZE } from '@/lib/config/brand-kit'
import { countOfferings } from '@/lib/data/offerings'
import type { MessageKey } from '@/lib/i18n'
import { validateImage, type ImageProblem } from '@/lib/media/image-file'
import { log } from '@/lib/observability/log'
import { profileProgress } from '@/lib/profile/progress'
import { allowRequest } from '@/lib/security/rate-limit'
import { setLogo } from '@/lib/services/brand-kit'
import { updateBusiness, updateProfile, upsertBusinessBasics } from '@/lib/services/business'
import { storeMedia } from '@/lib/services/media'
import { addOffering, removeOffering, saveWeeklyHours } from '@/lib/services/profile'
import { formatLocation } from '@/lib/utils/business'
import { basicsSchema, categoryStepSchema, locationStepSchema, nameStepSchema } from '@/lib/validation/business'
import {
  offeringIdSchema,
  offeringSchema,
  profileContactSchema,
  profileDescriptionSchema,
  profileLanguageSchema,
  weeklyHoursSchema,
} from '@/lib/validation/profile'
import { validationFailure, type ActionResult } from '@/lib/validation/result'
import { polishBusinessDescription } from '@/services/ai/service'
import { AIError } from '@/services/ai/types'
import { AI_ERROR_MESSAGES } from '@/lib/ai/error-messages'
import type { Tables, TablesUpdate } from '@/types/database'

/*
 * Lite business profile, one question per screen (Phase 10, Stage C). Every action re-checks the session,
 * validates on the server and writes only the signed-in owner's own business (never an id from the browser).
 * Each step is saved as soon as the owner taps "पुढे" (autosave), so they can stop and come back.
 */

const refresh = () => {
  revalidatePath('/profile', 'layout')
  revalidatePath('/dashboard', 'layout')
}

/** The owner's business, required by every step after the category. */
async function ownBusiness() {
  await requireUser()
  return getBusiness()
}

/** The optional steps (photo, description, products, hours) come after the required answers are in. */
async function readyBusiness() {
  const business = await ownBusiness()
  return business?.onboarding_completed_at ? business : null
}

const noBusiness = { ok: false as const, error: 'errors.saveFailed' as MessageKey }

/**
 * Once every required answer is in (name, category, phone, address, language) the shop is set up and the owner can
 * use the app; the optional steps can follow now or later. Adds that mark to the step's own update (one write).
 */
function withSetupMark<T extends TablesUpdate<'businesses'>>(business: Tables<'businesses'>, changed: T): T {
  if (business.onboarding_completed_at) return changed
  const merged = { ...business, ...changed } as Tables<'businesses'>
  if (!profileProgress({ business: merged, offeringsCount: 0 }).requiredDone) return changed
  return { ...changed, onboarding_completed_at: new Date().toISOString() }
}

/** Name: renames an existing shop. A new shop is created with its category on the next step (the database needs both). */
export async function saveNameStep(input: unknown): Promise<ActionResult> {
  const parsed = nameStepSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await ownBusiness()
  if (!business) return { ok: true }
  const result = await updateBusiness(parsed.data)
  if (result.ok) refresh()
  return result
}

/** Category: creates the shop on first use (with the name from the step before), else changes the category. */
export async function saveCategoryStep(input: unknown): Promise<ActionResult> {
  const business = await ownBusiness()
  if (business) {
    const parsed = categoryStepSchema.safeParse(input)
    if (!parsed.success) return validationFailure(parsed.error)
    const result = await updateBusiness(parsed.data)
    if (result.ok) refresh()
    return result
  }
  const parsed = basicsSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const result = await upsertBusinessBasics(parsed.data)
  if (result.ok) refresh()
  return result
}

export async function saveContactStep(input: unknown): Promise<ActionResult> {
  const parsed = profileContactSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await ownBusiness()
  if (!business) return noBusiness
  const result = await updateBusiness(withSetupMark(business, parsed.data))
  if (result.ok) refresh()
  return result
}

export async function saveAddressStep(input: unknown): Promise<ActionResult> {
  const parsed = locationStepSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await ownBusiness()
  if (!business) return noBusiness
  const result = await updateBusiness(withSetupMark(business, parsed.data))
  if (result.ok) refresh()
  return result
}

/** One language for the app and for the shop's posts (the owner can change either later). */
export async function saveLanguageStep(input: unknown): Promise<ActionResult> {
  const parsed = profileLanguageSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await ownBusiness()
  if (!business) return noBusiness
  const profile = await updateProfile({ preferred_language: parsed.data.language })
  if (!profile.ok) return profile
  const result = await updateBusiness(withSetupMark(business, { content_language: parsed.data.language }))
  if (result.ok) refresh()
  return result
}

const FILE_PROBLEMS: Record<ImageProblem, MessageKey> = {
  empty: 'media.error.notImage',
  notImage: 'media.error.notImage',
  tooLarge: 'media.error.tooLarge',
  dimensions: 'media.error.dimensions',
}

/**
 * A picture from the camera or gallery (shrunk in the browser, checked by content here), stored as the owner's
 * own picture. "shop" also makes it the shop's logo/photo; "offering" returns its id for a product or service.
 */
export async function uploadProfilePictureAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  if (!(await readyBusiness())) return noBusiness
  if (!(await allowRequest('brand_kit'))) return { ok: false, error: 'errors.rateLimited' }
  const purpose = formData.get('purpose') === 'offering' ? 'offering' : 'shop'
  const file = formData.get('file')
  if (!(file instanceof Blob)) return { ok: false, error: 'media.error.notImage' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const checked = validateImage(bytes)
  if (!checked.ok) return { ok: false, error: FILE_PROBLEMS[checked.problem] }

  // The browser shrinks shop photos to logo size first; a bigger file did not come from the app.
  if (purpose === 'shop' && (checked.info.width > LOGO_MAX_SIZE || checked.info.height > LOGO_MAX_SIZE)) return { ok: false, error: 'media.error.dimensions' }

  const stored = await storeMedia({
    bytes,
    info: checked.info,
    assetType: 'IMAGE',
    sourceType: 'UPLOAD',
    contentItemId: null,
    metadata: { kind: purpose === 'shop' ? 'logo' : 'offering' },
  })
  if (!stored.ok || !stored.data) return stored.ok ? { ok: false, error: 'errors.saveFailed' } : stored
  if (purpose === 'shop') {
    const result = await setLogo(stored.data.id)
    if (!result.ok) return result
  }
  refresh()
  revalidatePath('/dashboard/media')
  return { ok: true, data: { id: stored.data.id } }
}

export async function removeShopPhotoAction(): Promise<ActionResult> {
  if (!(await readyBusiness())) return noBusiness
  const result = await setLogo(null)
  if (result.ok) refresh()
  return result
}

export async function saveDescriptionStep(input: unknown): Promise<ActionResult> {
  const parsed = profileDescriptionSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  if (!(await readyBusiness())) return noBusiness
  const result = await updateBusiness(parsed.data)
  if (result.ok) refresh()
  return result
}

/**
 * "लिहायला मदत करा": tidies the owner's OWN words (never invents facts). Runs only on this explicit tap, one
 * call, no retries; uses one AI writing credit (reserved, then committed or released). Nothing is saved here:
 * the tidied text goes back into the box for the owner to check and save.
 */
export async function polishDescriptionAction(input: unknown): Promise<ActionResult<{ description: string }>> {
  const parsed = profileDescriptionSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const [business, profile] = await Promise.all([readyBusiness(), getProfile()])
  if (!business) return noBusiness
  // withUsage also applies the burst limit for AI writing before it reserves the credit.
  const language = [business.content_language, profile?.preferred_language].find((l): l is 'en' | 'mr' | 'hi' => l === 'en' || l === 'mr' || l === 'hi') ?? 'en'

  return withUsage('ai_text_generation', { type: 'business_description', id: business.id }, async () => {
    try {
      const result = await polishBusinessDescription({
        business: { name: business.business_name, category: business.business_category, location: formatLocation(business) || undefined },
        text: parsed.data.description,
        language,
      })
      return { ok: true, data: { description: result.description } }
    } catch (error) {
      const code = error instanceof AIError ? error.code : 'unknown'
      log.error('[profile] description help failed', code)
      return { ok: false, error: AI_ERROR_MESSAGES[code] }
    }
  })
}

export async function addOfferingAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = offeringSchema.safeParse(input)
  if (!parsed.success) return validationFailure(parsed.error)
  const business = await readyBusiness()
  if (!business) return noBusiness
  const result = await addOffering(business.id, parsed.data)
  if (result.ok) refresh()
  return result
}

export async function removeOfferingAction(id: unknown): Promise<ActionResult> {
  const parsed = offeringIdSchema.safeParse(id)
  if (!parsed.success) return { ok: false, error: 'errors.validation' }
  if (!(await readyBusiness())) return noBusiness
  const result = await removeOffering(parsed.data)
  if (result.ok) refresh()
  return result
}

export async function saveHoursStep(input: unknown): Promise<ActionResult> {
  const parsed = weeklyHoursSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'profile.hours.invalid' }
  if (!(await readyBusiness())) return noBusiness
  const result = await saveWeeklyHours(parsed.data)
  if (result.ok) refresh()
  return result
}

/** "बरोबर आहे, पुढे चला": the profile is saved; with every required answer in, the owner enters the app. */
export async function finishProfileAction(): Promise<ActionResult> {
  const [business, offeringsCount] = await Promise.all([ownBusiness(), countOfferings()])
  if (!business) return noBusiness
  const progress = profileProgress({ business, offeringsCount })
  if (!progress.requiredDone) return { ok: false, error: 'profile.preview.missingRequired' }
  if (!business.onboarding_completed_at) {
    const result = await updateBusiness({ onboarding_completed_at: new Date().toISOString() })
    if (!result.ok) return result
  }
  // Competitor features stage 3: a shared link's code (who told this shop about DukaanSathi), best effort.
  await claimReferralFromCookie()
  refresh()
  redirect('/dashboard')
}
