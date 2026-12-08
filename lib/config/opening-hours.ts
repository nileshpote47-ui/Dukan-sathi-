/**
 * Weekly opening hours (Phase 10, Stage C; owner's choice 2026-12-08: day + time, the old free-text field stays).
 * Stored in `businesses.opening_hours_weekly` as {"mon": {"open": "09:00", "close": "21:00"}, "tue": null, ...}:
 * all seven days, null = closed, 24-hour HH:MM, closing after opening. The database checks the same shape
 * (`is_valid_weekly_hours()`); tests/unit/config-sync.test.ts keeps the day keys in sync.
 */
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export type Weekday = (typeof WEEKDAYS)[number]

/** Suggested times when the owner first opens the hours step (a typical shop day). */
export const DEFAULT_OPEN_TIME = '09:00'
export const DEFAULT_CLOSE_TIME = '21:00'
