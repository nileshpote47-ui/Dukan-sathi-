/*
 * "जत्रा / उत्सव ऑफर" (competitor features stage 32; owner's report "DukaanSathi + Synqora: अंतिम अहवाल", feature 11
 * "जत्रा, उत्सवानुसार offer सूचना"; owner's choice "a b c d", 2026-12-16). The shop's own local fairs and festivals that
 * the checked national calendar (lib/config/festivals.ts) does not know: the owner notes the name in their own words and
 * the days; from FESTIVAL_OFFER_DAYS_BEFORE days before until the last day the app offers the festival-offer page for it.
 *
 * These limits mirror the database (supabase/migrations/20261216115558_local_events.sql: the name check, the days
 * check, local_events_guard() and local_events_limit()); the unit test competitor-stage-32 keeps them equal. Change
 * both together.
 */

export const LOCAL_EVENTS_PATH = '/dashboard/customers/jatra'

/** The name, one line of the owner's own words. */
export const LOCAL_EVENT_NAME_MIN = 2
export const LOCAL_EVENT_NAME_MAX = 40

/** At most this many days long, the first and last day included (the database: ends_on - starts_on <= 14). */
export const LOCAL_EVENT_DAYS_MAX = 15

/** Noted at most this many days ahead of India-time today (local_events_guard). */
export const LOCAL_EVENT_AHEAD_DAYS = 366

/** At most this many events that are not over yet, per shop (local_events_limit). */
export const LOCAL_EVENTS_MAX = 20

/** No day before this (the database check on starts_on). */
export const LOCAL_EVENT_EARLIEST = '2020-01-01'
