import { isBusinessCategory } from '@/lib/config/categories'
import { WEEKDAYS } from '@/lib/config/opening-hours'
import type { MessageKey, Translate } from '@/lib/i18n'
import { formatLocation } from '@/lib/utils/business'
import { formatClock } from '@/lib/utils/datetime'
import { weeklyHoursSchema } from '@/lib/validation/profile'
import type { Tables } from '@/types/database'

/*
 * "DukaanSathi does the work where it can" (master prompt 9): the fields the owner pastes into Google, Facebook
 * and Instagram, built ONLY from what the owner saved in their profile. Nothing is invented; an empty field stays
 * empty (the step page then links to the profile question).
 */

export type PreparedBusiness = Pick<
  Tables<'businesses'>,
  | 'business_name'
  | 'business_category'
  | 'phone'
  | 'whatsapp_number'
  | 'address_line'
  | 'village'
  | 'taluka'
  | 'district'
  | 'state'
  | 'pincode'
  | 'description'
  | 'brand_tagline'
  | 'opening_hours'
  | 'opening_hours_weekly'
>

/** Instagram allows 150 characters in the bio; Facebook's short bio is 101 characters. */
export const INSTAGRAM_BIO_MAX = 150
export const FACEBOOK_BIO_MAX = 101

/** Cuts at the last whole word that fits, without adding anything. */
export function fitText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return (space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')
}

export function fullAddress(b: PreparedBusiness): string {
  return [b.address_line?.trim(), formatLocation(b)].filter(Boolean).join(', ')
}

/** "Mon 09:00 – 21:00" per line; days with the same hours are kept on their own line (simple to read and copy). */
export function hoursText(b: PreparedBusiness, t: Translate, intl: string): string {
  const weekly = weeklyHoursSchema.safeParse(b.opening_hours_weekly)
  if (!weekly.success) return b.opening_hours?.trim() ?? ''
  return WEEKDAYS.map((day, index) => {
    const hours = weekly.data[day]
    const label = t(`calendar.weekday.${index}` as MessageKey)
    return `${label} ${hours ? `${formatClock(hours.open, intl)} – ${formatClock(hours.close, intl)}` : t('profile.hours.closed')}`
  }).join('\n')
}

export interface PreparedFields {
  name: string
  category: string
  address: string
  phone: string
  whatsapp: string
  hours: string
  description: string
  /** Facebook's short bio and Instagram's bio: the tagline if there is one, else the start of the description. */
  facebookBio: string
  instagramBio: string
}

export function preparedFields(b: PreparedBusiness, t: Translate, intl: string): PreparedFields {
  const category = isBusinessCategory(b.business_category) ? t(`category.${b.business_category}` as MessageKey) : ''
  const short = b.brand_tagline?.trim() || b.description?.trim() || ''
  const place = [b.village, b.district].filter(Boolean).join(', ')
  const instagram = [short, place && `📍 ${place}`, b.phone && `📞 ${b.phone}`].filter(Boolean).join('\n')
  return {
    name: b.business_name.trim(),
    category,
    address: fullAddress(b),
    phone: b.phone?.trim() ?? '',
    whatsapp: b.whatsapp_number?.trim() ?? '',
    hours: hoursText(b, t, intl),
    description: b.description?.trim() ?? '',
    facebookBio: fitText(short, FACEBOOK_BIO_MAX),
    instagramBio: instagram.length <= INSTAGRAM_BIO_MAX ? instagram : fitText(short, INSTAGRAM_BIO_MAX),
  }
}
