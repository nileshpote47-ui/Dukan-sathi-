import type { BusinessCategory } from '@/lib/config/categories'

/*
 * Comparing the shop with nearby shops on Google (competitor features stage 8; owner's decisions 2026-12-13).
 * What is compared, how far and how often, in one place.
 */

/**
 * How often (mirrors nearby_begin() in supabase/migrations/20261213145208_nearby_comparison.sql, which enforces it;
 * tests/unit/competitor-stage-8.test.ts keeps both the same): the comparison once per India-time calendar month,
 * finding the shop on Google at most 10 times a day.
 */
export const NEARBY_LIMITS = { comparePerMonth: 1, findPerDay: 10 } as const

/** Same kind of shops within 2 km; when fewer than 3 other shops are found there, within 5 km (owner's choice). */
export const NEARBY_RADIUS_METERS = { first: 2000, wider: 5000 } as const
export const NEARBY_MIN_OTHERS = 3

/** Google gives at most 20 shops per search; the page shows them all, most reviews first. */
export const NEARBY_MAX_RESULTS = 20
/** Shops shown when the owner looks for their own shop on Google. */
export const NEARBY_FIND_MAX = 5
export const PLACES_TIMEOUT_MS = 10_000

export const PLACES_PROVIDER_IDS = ['google', 'mock'] as const
export type PlacesProviderId = (typeof PLACES_PROVIDER_IDS)[number]

/**
 * Which Google shops count as "the same kind" for each category: Google place types (Table A of
 * developers.google.com/maps/documentation/places/web-service/place-types, checked 2026-12-13), searched with Nearby
 * Search. Kinds Google has no type for are searched by words (Text Search) in the same area. "other" uses the type
 * Google itself gives the owner's shop, when it is a specific one.
 */
export const NEARBY_KINDS: Record<BusinessCategory, { types: readonly string[] } | { words: string } | null> = {
  grocery: { types: ['grocery_store', 'supermarket', 'convenience_store', 'general_store'] },
  mobile_shop: { types: ['cell_phone_store'] },
  clothing: { types: ['clothing_store', 'womens_clothing_store'] },
  electronics: { types: ['electronics_store'] },
  hardware: { types: ['hardware_store', 'building_materials_store', 'home_improvement_store'] },
  footwear: { types: ['shoe_store'] },
  jewellery: { types: ['jewelry_store'] },
  medical_pharmacy: { types: ['pharmacy', 'drugstore'] },
  restaurant_food: { types: ['restaurant', 'cafe', 'meal_takeaway'] },
  bakery: { types: ['bakery', 'cake_shop', 'pastry_shop'] },
  salon: { types: ['beauty_salon', 'hair_salon', 'barber_shop', 'nail_salon'] },
  automobile: { types: ['car_repair', 'auto_parts_store', 'tire_shop'] },
  repair_services: { words: 'repair shop' },
  coaching_education: { words: 'coaching classes' },
  agriculture_agro_input: { words: 'fertilizer and seeds shop' },
  nursery: { types: ['garden_center'] },
  dairy: { words: 'dairy milk shop' },
  farm_equipment: { words: 'tractor and farm equipment dealer' },
  furniture: { types: ['furniture_store'] },
  stationery: { words: 'stationery shop' },
  other: null,
}

/** Google types too general to mean "the same kind of shop". */
export const NEARBY_GENERAL_TYPES: readonly string[] = ['store', 'establishment', 'point_of_interest', 'food', 'health']

/** The comparison page (Lite and Pro). */
export const NEARBY_PATH = '/dashboard/nearby'
