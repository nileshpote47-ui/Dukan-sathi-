/*
 * Farmers' crops and crop reminders (competitor features stage 29; owner's report 2026-12-15, features 26 "शेतकरी
 * यादी + पीक + लागवड तारीख" and 27 "पिकाच्या अवस्थेनुसार शेतकऱ्याला reminder"; owner's choice 2026-12-16).
 *
 * A farmer is a customer in "माझे ग्राहक". The owner notes which crop a customer grows and the day it was sown or
 * planted; the shop's own reminder plan says, per crop, after how many days which line goes to the farmer. The app
 * ships NO farming advice of its own: every reminder line is the owner's words (nothing invented), sent one farmer at
 * a time from the owner's own WhatsApp with the stop line.
 *
 * Each limit below is mirrored in the database (migration `customer_crops`); change both together.
 */

/** The crops a customer can have, in the order the picker shows them. Mirrors the `crop` checks (config-sync test). */
export const CROP_KINDS = [
  'cotton',
  'soybean',
  'tur',
  'sugarcane',
  'onion',
  'wheat',
  'gram',
  'jowar',
  'bajra',
  'maize',
  'rice',
  'moong',
  'urad',
  'groundnut',
  'sunflower',
  'tomato',
  'chilli',
  'vegetables',
  'pomegranate',
  'grapes',
  'banana',
  'citrus',
  'mango',
  'turmeric',
  'other',
] as const

export type CropKind = (typeof CROP_KINDS)[number]

export const isCropKind = (value: string): value is CropKind => (CROP_KINDS as readonly string[]).includes(value)

export const CROPS_PATH = '/dashboard/customers/crops'
export const CROP_PLAN_PATH = '/dashboard/customers/crops/plan'

/** At most this many crops per customer (database trigger `customer_crops_limit`). */
export const CROPS_PER_CUSTOMER_MAX = 5
/** At most this many reminders per crop in a shop's plan (database trigger `crop_reminder_steps_limit`). */
export const CROP_STEPS_PER_CROP_MAX = 12
/** A reminder is 1 to this many days after sowing (database check). */
export const CROP_STEP_DAY_MAX = 365
/** A reminder line is the owner's own words, this long (database check). */
export const CROP_STEP_TEXT_MIN = 3
export const CROP_STEP_TEXT_MAX = 200
/** A sowing or planting day is not before this day (database check) and never after India-time today (trigger). */
export const CROP_SOWN_EARLIEST = '2020-01-01'

/** A reminder the owner has not sent yet stays on the list this many days after its day, then drops off. */
export const CROP_REMINDER_LATE_DAYS = 3
/** The crop page also shows the reminders of the next this many days (read only). */
export const CROP_UPCOMING_DAYS = 7

/*
 * Competitor features stage 31 (owner's choice "पिकं CSV फाइलमध्ये", 2026-12-16): other names people often write for a
 * crop in a customer file, besides the app's own crop words in the three languages (which the file page adds). Matched
 * after tidying (lower case, brackets and dashes as spaces). A name that is not known is never guessed.
 */
export const CROP_FILE_ALIASES: Readonly<Record<string, CropKind>> = {
  cottonseed: 'cotton',
  'कपाशी': 'cotton',
  soyabean: 'soybean',
  soya: 'soybean',
  'सोयाबिन': 'soybean',
  toor: 'tur',
  arhar: 'tur',
  'pigeon pea': 'tur',
  'तुर': 'tur',
  'तुअर': 'tur',
  'अरहर': 'tur',
  'ऊस पीक': 'sugarcane',
  cane: 'sugarcane',
  chana: 'gram',
  'चणा': 'gram',
  sorghum: 'jowar',
  jowari: 'jowar',
  'pearl millet': 'bajra',
  corn: 'maize',
  paddy: 'rice',
  'तांदूळ': 'rice',
  'चावल': 'rice',
  'green gram': 'moong',
  'black gram': 'urad',
  peanut: 'groundnut',
  'शेंगदाणा': 'groundnut',
  chili: 'chilli',
  vegetable: 'vegetables',
  'भाजी': 'vegetables',
  grape: 'grapes',
  'द्राक्ष': 'grapes',
  orange: 'citrus',
  'संत्री': 'citrus',
  'संत्रा': 'citrus',
  'मोसंबी': 'citrus',
  'संतरा': 'citrus',
}
