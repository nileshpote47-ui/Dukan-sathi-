import { STUDY_INTAKE_LIMITS, STUDY_LANGUAGES, type SalesMode, type StudyLanguage } from '@/lib/config/synqora'

/*
 * What DukaanSathi sends to Synqora for the study (competitor features stage 19): ONLY the shop's own saved business
 * details, mapped to Synqora's BusinessIntake. Never sent: phone, email, WhatsApp number, UPI ID, customers,
 * birthdays, the owner's name, the shop's map location, login details. The consent screen shows exactly these values.
 * Pure (no server or browser code), so the consent screen and the server build the same thing.
 */

/** The business columns the study may read (nothing else is passed in). */
export interface StudyBusiness {
  business_name: string
  description: string | null
  pincode: string | null
  village: string | null
  taluka: string | null
  district: string | null
  target_customers: string | null
}

/** Exactly what is sent (Synqora's BusinessIntake fields; the others take Synqora's own empty defaults). */
export interface StudyIntake {
  businessName: string
  description: string
  pincode: string
  city: string
  area: string
  salesMode: SalesMode
  products: string[]
  customers: string
  language: StudyLanguage
}

/** The keys of StudyIntake, in the order the consent screen lists them. */
export const INTAKE_KEYS = [
  'businessName',
  'description',
  'pincode',
  'city',
  'area',
  'salesMode',
  'products',
  'customers',
  'language',
] as const satisfies readonly (keyof StudyIntake)[]

export type MissingDetail = 'description' | 'pincode'

const clean = (value: string | null | undefined, max: number): string =>
  (value ?? '').replace(/\s+/g, ' ').trim().slice(0, max).trim()

/** The study's language: the owner's app language when it is one of the study's, else Marathi. */
export function studyLanguage(language: string | null | undefined): StudyLanguage {
  return (STUDY_LANGUAGES as readonly string[]).includes(language ?? '') ? (language as StudyLanguage) : 'mr'
}

/**
 * The intake for this shop, or the details the owner must fill first (a description and a 6-digit pincode: Synqora
 * needs both to study the right place).
 */
export function buildStudyIntake(
  business: StudyBusiness,
  offeringNames: readonly string[],
  salesMode: SalesMode,
  language: string | null | undefined,
): { ok: true; intake: StudyIntake } | { ok: false; missing: MissingDetail[] } {
  const description = clean(business.description, STUDY_INTAKE_LIMITS.description)
  const pincode = (business.pincode ?? '').trim()
  const missing: MissingDetail[] = []
  if (!description) missing.push('description')
  if (!/^\d{6}$/.test(pincode)) missing.push('pincode')
  if (missing.length) return { ok: false, missing }

  const products: string[] = []
  for (const name of offeringNames) {
    const item = clean(name, STUDY_INTAKE_LIMITS.product)
    if (item && !products.includes(item)) products.push(item)
    if (products.length >= STUDY_INTAKE_LIMITS.products) break
  }
  const area = [business.village, business.taluka]
    .map((part) => clean(part, STUDY_INTAKE_LIMITS.place))
    .filter((part, index, all) => part && all.indexOf(part) === index)
    .join(', ')

  return {
    ok: true,
    intake: {
      businessName: clean(business.business_name, STUDY_INTAKE_LIMITS.businessName),
      description,
      pincode,
      city: clean(business.district, STUDY_INTAKE_LIMITS.place),
      area,
      salesMode,
      products,
      customers: clean(business.target_customers, STUDY_INTAKE_LIMITS.customers),
      language: studyLanguage(language),
    },
  }
}
