/*
 * "Google review ला उत्तर" (competitor features stage 10, owner's choice 2026-12-13): the owner pastes one customer
 * review, AI writes a short polite reply from the shop (one AI writing credit), and the owner posts it on Google
 * themselves. Nothing is stored.
 */
export const REVIEW_REPLY_PATH = '/dashboard/review-reply'

/** Longest review the owner can paste (Google reviews are at most a few thousand characters). */
export const REVIEW_TEXT_MAX = 2000

/** Longest customer name. */
export const REVIEW_NAME_MAX = 60

/** The stars a Google review can have. */
export const REVIEW_STARS = [1, 2, 3, 4, 5] as const
