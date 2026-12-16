import { HIDDEN_CHANNELS } from '@/lib/config/hidden'
import { CHANNELS, type Channel } from '@/lib/config/publishing'

/*
 * Which channels a plan may use and how many accounts it may connect (plan data from billing_plans,
 * owner's decision). Pure helpers, used by the server checks (connect + publish) and the pages.
 * Free (Phase 10, Stage D, owner's decision 2026-12-11): 2 accounts, at most 1 per channel, so one Facebook Page
 * AND one Instagram account.
 */

export interface PlanChannelRules {
  allowed_channels: string[] | null | undefined
  max_connected_accounts: number | null | undefined
  /** At most this many accounts of ONE channel (null/undefined = no per-channel limit). */
  max_accounts_per_channel?: number | null
}

export function allowedChannels(plan: PlanChannelRules): Channel[] {
  const list = plan.allowed_channels ?? [...CHANNELS]
  return CHANNELS.filter((c) => list.includes(c) && !HIDDEN_CHANNELS.includes(c))
}

export const planAllowsChannel = (plan: PlanChannelRules, channel: Channel) => allowedChannels(plan).includes(channel)

const perChannelLimit = (plan: PlanChannelRules) => plan.max_accounts_per_channel ?? Infinity

/**
 * The accounts a plan may use: on plans with a connected-account limit only the earliest connected ones count
 * (e.g. after moving down to Free), within the per-channel limit. Disconnected accounts never count.
 */
export function usableAccountIds<T extends { id: string; channel: string; status: string; connected_at: string }>(plan: PlanChannelRules, accounts: T[]): Set<string> {
  const active = accounts
    .filter((a) => a.status !== 'DISCONNECTED' && planAllowsChannel(plan, a.channel as Channel))
    .sort((a, b) => a.connected_at.localeCompare(b.connected_at))
  const limit = plan.max_connected_accounts ?? Infinity
  const perChannel = new Map<string, number>()
  const out = new Set<string>()
  for (const account of active) {
    if (out.size >= limit) break
    const used = perChannel.get(account.channel) ?? 0
    if (used >= perChannelLimit(plan)) continue
    perChannel.set(account.channel, used + 1)
    out.add(account.id)
  }
  return out
}

/**
 * Accounts from a new connection that may be saved: only allowed channels (and only the channel the owner picked,
 * when given), reconnecting an existing account never needs a new slot, and new accounts only while slots are free
 * (in total and in their channel).
 */
export function acceptNewAccounts<T extends { channel: Channel; externalId: string }>(
  plan: PlanChannelRules,
  incoming: T[],
  existing: { channel: string; external_account_id: string; status: string }[],
  only?: Channel | null,
): T[] {
  const active = existing.filter((a) => a.status !== 'DISCONNECTED')
  const known = new Set(active.map((a) => `${a.channel}:${a.external_account_id}`))
  let free = (plan.max_connected_accounts ?? Infinity) - active.length
  const perChannelFree = new Map<string, number>()
  const channelFree = (channel: string) =>
    perChannelFree.get(channel) ?? perChannelLimit(plan) - active.filter((a) => a.channel === channel).length
  const out: T[] = []
  for (const account of incoming) {
    if (!planAllowsChannel(plan, account.channel)) continue
    if (only && account.channel !== only) continue
    if (known.has(`${account.channel}:${account.externalId}`)) {
      out.push(account)
    } else if (free > 0 && channelFree(account.channel) > 0) {
      out.push(account)
      free--
      perChannelFree.set(account.channel, channelFree(account.channel) - 1)
    }
  }
  return out
}

/**
 * Free slots for new accounts (Infinity when the plan has no limit). With a channel: the slots left for THAT
 * channel (the smaller of the total and the per-channel limit).
 */
export function freeSlots(plan: PlanChannelRules, existing: { status: string; channel?: string }[], channel?: Channel): number {
  const active = existing.filter((a) => a.status !== 'DISCONNECTED')
  const total = plan.max_connected_accounts == null ? Infinity : Math.max(0, plan.max_connected_accounts - active.length)
  if (!channel) return total
  const inChannel = Math.max(0, perChannelLimit(plan) - active.filter((a) => a.channel === channel).length)
  return Math.min(total, inChannel)
}

/** Plans that limit accounts per channel: the owner connects one channel at a time (e.g. Free: a Page, then Instagram). */
export const limitsPerChannel = (plan: PlanChannelRules) => plan.max_accounts_per_channel != null
