/*
 * The daily post reminder (competitor features stage 9, owner's choice 2026-12-13): the times an owner can pick in
 * Settings, as India-time hours. The database allows 6–22 (profiles.daily_post_hour check in
 * supabase/migrations/20261213223421_daily_post_reminder.sql); every choice here must stay inside that range.
 * Morning before opening, mid-morning, the afternoon lull, evening and night.
 */
export const DAILY_POST_HOURS = [8, 10, 13, 18, 20] as const
export type DailyPostHour = (typeof DAILY_POST_HOURS)[number]

/** Mirrors the database check on profiles.daily_post_hour. */
export const DAILY_POST_HOUR_RANGE = { min: 6, max: 22 } as const

export const isDailyPostHour = (value: unknown): value is DailyPostHour =>
  typeof value === 'number' && (DAILY_POST_HOURS as readonly number[]).includes(value)
