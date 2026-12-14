/*
 * "आठवड्याचा हिशोब" (competitor features stage 18, owner's choice 2026-12-14): where the weekly summary notification
 * opens. On by default (profiles.weekly_summary); sent every Monday at 09:23 India time (pg_cron 'weekly-summary',
 * supabase/migrations/20261214095158_weekly_summary.sql) to phones where the owner turned notifications on.
 */
export const WEEK_SUMMARY_PATH = '/dashboard/week'
