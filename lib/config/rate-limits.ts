/*
 * Short-window burst limits per signed-in user (Phase 8). A safety layer against scripted or
 * accidental floods of expensive calls; monthly plan limits (Phase 5) still decide what an
 * owner may use. Generous enough that nobody using the app normally ever meets them.
 */
export const RATE_LIMITS = {
  ai_text_generation: { limit: 20, windowSeconds: 5 * 60 },
  image_generation: { limit: 10, windowSeconds: 5 * 60 },
  reel_generation: { limit: 10, windowSeconds: 5 * 60 },
  media_export: { limit: 30, windowSeconds: 5 * 60 },
  // Rendered carousel slides (up to 10 per save, a few saves while editing; the save itself is media_export).
  carousel_slide: { limit: 60, windowSeconds: 10 * 60 },
  social_publishing: { limit: 30, windowSeconds: 10 * 60 },
  direct_poster: { limit: 6, windowSeconds: 10 * 60 },
  voiceover: { limit: 10, windowSeconds: 10 * 60 },
  // AI video clips cost money each (status checks are not counted). Enough to make every part of the
  // longest reel (AI_VIDEO_PARTS.maxParts = 8) plus a couple of remakes in one sitting; the monthly plan
  // limit still caps what is spent.
  ai_video: { limit: 10, windowSeconds: 30 * 60 },
  // Free stock photo search and save (Pixabay allows 100 requests a minute for the whole app).
  stock_search: { limit: 30, windowSeconds: 5 * 60 },
  stock_save: { limit: 20, windowSeconds: 10 * 60 },
  social_connect: { limit: 20, windowSeconds: 10 * 60 },
  // Brand Kit logo uploads (My Dukaan).
  brand_kit: { limit: 20, windowSeconds: 10 * 60 },
  posting_slots: { limit: 40, windowSeconds: 10 * 60 },
  // "किमती जतन करा" on the rate card (competitor features stage 2): a few saves while the owner fixes prices.
  rate_card_prices: { limit: 30, windowSeconds: 10 * 60 },
  // Competitor features stage 3: adding customers (one, or up to 50 picked from the phone at once), saving the UPI ID,
  // and typing who told the shop about DukaanSathi (a code has 32^6 values: a few tries are plenty).
  customers_save: { limit: 30, windowSeconds: 10 * 60 },
  upi_save: { limit: 20, windowSeconds: 10 * 60 },
  referral_claim: { limit: 10, windowSeconds: 10 * 60 },
  // Competitor features stage 4: changing a customer's name or birthday (an owner may fill in many birthdays in one go).
  customer_edit: { limit: 120, windowSeconds: 10 * 60 },
  // Competitor features stage 28: "आज आले" — a busy shop may note many customers' visits in a day.
  customer_visit: { limit: 200, windowSeconds: 10 * 60 },
  // Competitor features stage 21: renaming or removing a customer group (a few taps while tidying the groups).
  customer_group: { limit: 30, windowSeconds: 10 * 60 },
  // Competitor features stage 29: noting or removing farmers' crops at the counter, and writing the crop reminder plan.
  customer_crop: { limit: 120, windowSeconds: 10 * 60 },
  crop_plan: { limit: 60, windowSeconds: 10 * 60 },
  // Competitor features stage 32: noting or removing the shop's local fairs and festivals (a few taps a year).
  local_event: { limit: 30, windowSeconds: 10 * 60 },
  // Competitor features stage 33: making a new join QR (the old one stops); a rare tap.
  join_link_new: { limit: 5, windowSeconds: 60 * 60 },
  // Competitor features stage 22: a customer file is added 50 customers at a time (500 = 10 saves, with room to try
  // again), and the list is downloaded on request.
  customers_import: { limit: 40, windowSeconds: 10 * 60 },
  customers_export: { limit: 20, windowSeconds: 10 * 60 },
  // Competitor features stage 7: turning phone notifications on (a few phones, a few tries) and "send a test".
  push_save: { limit: 20, windowSeconds: 10 * 60 },
  push_test: { limit: 5, windowSeconds: 10 * 60 },
  // Competitor features stage 9: choosing the daily post reminder time (a few taps while deciding).
  daily_post_save: { limit: 20, windowSeconds: 10 * 60 },
  // Competitor features stage 18: turning the Monday weekly summary on or off.
  weekly_summary_save: { limit: 20, windowSeconds: 10 * 60 },
  // Competitor features stage 8: finding the shop on Google and the monthly comparison (each a paid Google search;
  // the database also allows only 10 finds a day and one comparison a month), and choosing the shop.
  nearby_find: { limit: 5, windowSeconds: 10 * 60 },
  nearby_compare: { limit: 5, windowSeconds: 10 * 60 },
  nearby_choose: { limit: 20, windowSeconds: 10 * 60 },
  // Competitor features stage 19: asking Synqora for the study (the database also allows one a month and one at a
  // time) and removing a study.
  synqora_study: { limit: 5, windowSeconds: 10 * 60 },
  synqora_forget: { limit: 10, windowSeconds: 10 * 60 },
  // Website address check while the owner types (Phase 10, Stage D); saving checks again.
  site_slug_check: { limit: 30, windowSeconds: 60 },
} as const satisfies Record<string, { limit: number; windowSeconds: number }>

export type RateLimitedAction = keyof typeof RATE_LIMITS

/*
 * Mobile sign-in codes (Phase 10, Stage C): every SMS costs money and is a target for SMS-pumping fraud,
 * so codes are limited per mobile number and per network address BEFORE Supabase is asked to send one.
 * Counted by auth_rate_hit() with hashed subjects (no number or address is stored). Supabase's own
 * limits (one code a minute per number, a project-wide hourly cap) still apply on top.
 */
export const SIGN_IN_CODE_LIMITS = {
  // A real owner needs one code, sometimes a second or third when the SMS is slow.
  code_send_number: { limit: 3, windowSeconds: 15 * 60 },
  code_send_number_day: { limit: 8, windowSeconds: 24 * 60 * 60 },
  // One shop, one family phone, a few numbers tried: generous, but stops a script walking a number range.
  code_send_address: { limit: 10, windowSeconds: 60 * 60 },
  // Wrong codes typed for one number (each code also expires on its own).
  code_check_number: { limit: 10, windowSeconds: 15 * 60 },
} as const satisfies Record<string, { limit: number; windowSeconds: number }>

export type SignInCodeLimit = keyof typeof SIGN_IN_CODE_LIMITS

/**
 * The shop's join page (competitor features stage 33): a signed-out customer adds their own number. Counted before
 * anything is saved, by keyed hashes only (auth_rate_hit), and failing closed. Many phones share one network address
 * on mobile data, so the address limits are generous; one number is added at most a few times an hour; one shop's
 * page takes at most 200 joins a day (a busy fair), and the list itself stops at CUSTOMER_LIST_MAX.
 */
export const JOIN_LIMITS = {
  join_address: { limit: 20, windowSeconds: 10 * 60 },
  join_address_day: { limit: 100, windowSeconds: 24 * 60 * 60 },
  join_number: { limit: 3, windowSeconds: 60 * 60 },
  join_shop_day: { limit: 200, windowSeconds: 24 * 60 * 60 },
} as const satisfies Record<string, { limit: number; windowSeconds: number }>

export type JoinLimit = keyof typeof JOIN_LIMITS
