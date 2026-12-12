import type { SubscriptionStatus } from '@/lib/config/billing'

/*
 * Pure billing-state rules for DISPLAY. They mirror the database function
 * billing_entitling_subscription(), which is what actually decides limits (server-side).
 */

export interface SubscriptionLike {
  status: string
  /** 'free_month' and 'trial' end exactly at their end (no grace day); others get one day for the renewal webhook. */
  provider?: string
  current_period_start: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
  created_at: string
}

const DAY = 24 * 60 * 60 * 1000

/**
 * Same rule as the database: only ACTIVE gives paid access, until the period end + 1 day
 * (time for the renewal webhook). A failed renewal (PAST_DUE) pauses access immediately.
 * The free Starter month (provider 'free_month', Stage E) and the free trial end exactly at their end: nothing renews them.
 */
export function isEntitling(sub: SubscriptionLike, now = Date.now()): boolean {
  if (sub.status !== 'ACTIVE' || !sub.current_period_end) return false
  return now < new Date(sub.current_period_end).getTime() + (sub.provider === 'free_month' || sub.provider === 'trial' ? 0 : DAY)
}

export function entitlingSubscription<T extends SubscriptionLike>(subs: T[], now = Date.now()): T | null {
  return (
    [...subs]
      .filter((s) => isEntitling(s, now))
      .sort((a, b) => (b.current_period_start ?? b.created_at).localeCompare(a.current_period_start ?? a.created_at))[0] ?? null
  )
}

export type BillingDisplayState = 'free' | 'free_month' | 'trial' | 'trial_ended' | 'renewing' | 'cancel_at_period_end' | 'past_due' | 'activating' | 'expired'

/** What the owner sees on the billing page. Never derived from the browser. */
export function displayState(current: SubscriptionLike | null, latest: SubscriptionLike | null, now = Date.now()): BillingDisplayState {
  if (current?.provider === 'free_month') return 'free_month'
  if (current?.provider === 'trial') return 'trial'
  if (current) return current.cancel_at_period_end ? 'cancel_at_period_end' : 'renewing'
  if (latest?.status === 'AUTHENTICATED') return 'activating'
  if (latest?.provider === 'trial') return 'trial_ended'
  if (latest?.status === 'PAST_DUE') return 'past_due'
  if (latest && (['ACTIVE', 'EXPIRED', 'CANCELLED'] as SubscriptionStatus[]).includes(latest.status as SubscriptionStatus)) {
    // Had a paid plan that is no longer active (period over, cancelled or renewal failed).
    if (latest.current_period_end && new Date(latest.current_period_end).getTime() <= now + DAY) return 'expired'
  }
  return 'free'
}

export type UsageLevel = 'available' | 'low' | 'reached'

export function usageLevel(remaining: number, limit: number, lowShare: number): UsageLevel {
  if (remaining <= 0) return 'reached'
  if (limit > 0 && remaining / limit <= lowShare) return 'low'
  return 'available'
}

/**
 * May this shop start its one free trial? Only when it never had a trial and never had a paid or complimentary
 * plan (a checkout that was started but never paid does not count). The database checks the same rule
 * (billing_start_trial); this only decides whether the button is shown.
 */
export function canStartTrial(subs: { provider: string; status: string }[]): boolean {
  return !subs.some((s) => s.provider === 'trial' || s.status !== 'AUTHENTICATED')
}

/** Whole days left in a trial, counted up (a trial ending in 3 hours still has "1 day" left). */
export function trialDaysLeft(end: string | null, now = Date.now()): number {
  if (!end) return 0
  return Math.max(0, Math.ceil((new Date(end).getTime() - now) / DAY))
}
