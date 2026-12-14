/*
 * Website visits (competitor features stage 16, owner's choice 2026-12-14): how many people opened the shop's website,
 * shown only to its owner. Only one number per shop per India-time day is stored (shop_website_visits); nothing about
 * the visitor. Mirrors the database: the cap is the check on shop_website_visits.visits and the limit in
 * website_count_visit() (tests/unit/competitor-stage-16.test.ts keeps them the same).
 */

/** At most this many visits are counted per shop per India-time day, so a script cannot inflate the number forever. */
export const WEBSITE_VISITS_DAY_CAP = 5000

/** The first India-time day visits were counted (the day stage 16 went live). Earlier visits are not known. */
export const WEBSITE_VISITS_SINCE = '2026-12-14'

/** Path on a shop's own address that the visitor's browser tells "someone opened this page" (proxy.ts). */
export const VISIT_PATH = '/visit'

/** The app route that does the counting (proxy.ts rewrites <slug>.dukaansathi.co.in/visit here). */
export const visitRoute = (slug: string) => `/api/site-visit/${slug}`

/**
 * Added to the website link inside the app ("Open website"): that phone is the owner's, so it is never counted again
 * (remembered on that phone only). The page removes it from the address bar at once, so a copied link never carries it.
 */
export const OWNER_MARK_PARAM = 'from'
export const OWNER_MARK_VALUE = 'owner'

/** Keys in the visitor's own browser storage (never sent anywhere): the last day counted, and "this is the owner". */
export const visitDayKey = (slug: string) => `ds-site-visit:${slug}`
export const ownerPhoneKey = (slug: string) => `ds-site-owner:${slug}`

/** How many days the owner's card looks back (this month or the last 7 days, whichever starts earlier). */
export const VISIT_WEEK_DAYS = 7
