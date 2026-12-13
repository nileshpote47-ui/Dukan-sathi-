import 'server-only'
import { formatPrice } from '@/lib/billing/format'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { getTranslator, type Translate } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { createClient } from '@/lib/supabase/server'
import { formatLongDate, intlLocale } from '@/lib/utils/datetime'
import { sendEmail, getEmailProvider } from '@/services/email/service'
import type { EmailProvider } from '@/services/email/types'
import { serverSecret, siteUrl } from '@/services/publishing/env'
import { getPushProvider } from '@/services/push/service'
import type { PushProvider } from '@/services/push/types'
import { reminderEmail } from './email'
import { REMINDER_WORDS, reminderText } from './messages'
import { plannedDeliveries, pushTargets, type Delivery, type DueRow, type ReminderKind } from './plan'
import { stopToken } from './stop-token'

/*
 * The daily reminder run (competitor features stage 7). pg_cron calls /api/reminders/run once a day (09:47 India
 * time) with the server secret, only when some shop has a website year, free month or trial ending soon. For each
 * reminder day that is due, each channel is claimed in the database first (reminders_begin: once per shop, end
 * date, day and channel), then sent, then marked sent/failed. A failed send is not retried (the app still shows
 * the reminder, and the next reminder day sends again). Nothing is sent to a channel that is not set up.
 */

const RUN_BUDGET_MS = 50_000

interface Prices {
  websitePaise: number | null
  starterPaise: number | null
  currency: string
}

export interface ReminderRunResult {
  shops: number
  email: number
  push: number
  failed: number
}

type Supabase = Awaited<ReturnType<typeof createClient>>

async function readPrices(supabase: Supabase): Promise<Prices> {
  const [products, plans] = await Promise.all([
    supabase.from('billing_products').select('slug, price_paise, currency').eq('slug', 'website-yearly').maybeSingle(),
    supabase.from('billing_plans').select('slug, price_paise, currency').eq('slug', 'starter').maybeSingle(),
  ])
  if (products.error || plans.error) log.warn('[reminders] prices read', { code: products.error?.code ?? plans.error?.code })
  return {
    websitePaise: products.data?.price_paise ?? null,
    starterPaise: plans.data?.price_paise ?? null,
    currency: products.data?.currency ?? plans.data?.currency ?? 'INR',
  }
}

function priceFor(kind: ReminderKind, prices: Prices, locale: string): string {
  const paise = kind === 'website' ? prices.websitePaise : kind === 'free_month' ? prices.starterPaise : null
  return paise === null ? '' : formatPrice(paise, prices.currency, locale)
}

/** The words of one reminder for one shop, in the owner's app language. */
export function deliveryWords(row: Pick<DueRow, 'business_name' | 'language'>, delivery: Delivery, prices: Prices) {
  const language: LanguageCode = row.language && isLanguageCode(row.language) ? row.language : DEFAULT_LANGUAGE
  const t: Translate = getTranslator(language)
  const locale = intlLocale(language)
  const text = reminderText(t, delivery.kind, delivery.reminder, priceFor(delivery.kind, prices, locale))
  const line = t(`remind.email.${REMINDER_WORDS[delivery.kind]}`, { shop: row.business_name, date: formatLongDate(delivery.periodEnd, locale) })
  return { language, t, text, line }
}

async function sendOne(
  row: DueRow,
  delivery: Delivery,
  context: { supabase: Supabase; secret: string; prices: Prices; email: EmailProvider | null; push: PushProvider | null; deliveryId: string },
): Promise<'sent' | 'failed' | 'skipped'> {
  const { language, t, text, line } = deliveryWords(row, delivery, context.prices)
  const site = siteUrl()
  if (delivery.channel === 'email') {
    const token = stopToken(row.owner_id, context.secret)
    if (!context.email || !row.email || !token) return 'skipped'
    const email = reminderEmail({
      t,
      language,
      text,
      line,
      appUrl: `${site}${text.path}`,
      stopUrl: `${site}/reminders/stop?t=${token}&lang=${language}`,
      shopName: row.business_name,
    })
    const result = await sendEmail(context.email, {
      to: row.email,
      ...email,
      headers: {
        // One-click unsubscribe (RFC 8058): mail apps show "Unsubscribe" and POST to this address.
        'List-Unsubscribe': `<${site}/api/reminders/unsubscribe?t=${token}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      idempotencyKey: `reminder-${context.deliveryId}`,
    })
    return result.ok ? 'sent' : result.reason
  }
  if (!context.push) return 'skipped'
  let delivered = 0
  for (const target of pushTargets(row.push)) {
    const result = await context.push.send(target, { title: text.title, body: text.body, url: text.path, tag: `reminder-${delivery.kind}`, lang: language })
    if (result.ok) delivered++
    if (result.ok || result.gone) {
      const { error } = await context.supabase.rpc('reminders_push_result', { p_secret: context.secret, p_endpoint: target.endpoint, p_gone: !result.ok })
      if (error) log.warn('[reminders] push result', { code: error.code })
    }
  }
  return delivered > 0 ? 'sent' : 'failed'
}

export async function runReminders(now = new Date(), options?: { onlyBusinessId: string | null }): Promise<ReminderRunResult> {
  const result: ReminderRunResult = { shops: 0, email: 0, push: 0, failed: 0 }
  const secret = serverSecret()
  if (!secret) return result
  const email = getEmailProvider()
  const push = getPushProvider()
  if (!email && !push) return result
  const started = Date.now()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('reminders_due', { p_secret: secret, p_now: now.toISOString() })
  if (error) {
    log.error('[reminders] due', { code: error.code })
    return result
  }
  // Test mode: only the one test shop (never real shops sharing the database).
  const rows = ((data ?? []) as DueRow[]).filter((row) => !options || row.business_id === options.onlyBusinessId)
  let prices: Prices | null = null
  for (const row of rows) {
    if (Date.now() - started > RUN_BUDGET_MS) break // tomorrow's run catches up only on that day's reminders
    const deliveries = plannedDeliveries(row, now, { email: Boolean(email), push: Boolean(push) })
    if (!deliveries.length) continue
    result.shops++
    prices ??= await readPrices(supabase)
    for (const delivery of deliveries) {
      const { data: id, error: beginError } = await supabase.rpc('reminders_begin', {
        p_secret: secret,
        p_business_id: row.business_id,
        p_kind: delivery.kind,
        p_period_end: delivery.periodEnd,
        p_stage: delivery.reminder.stage,
        p_channel: delivery.channel,
      })
      if (beginError) {
        log.error('[reminders] begin', { code: beginError.code })
        continue
      }
      if (!id) continue // already sent (or being sent) for this day
      let status: 'sent' | 'failed' | 'skipped'
      try {
        status = await sendOne(row, delivery, { supabase, secret, prices, email, push, deliveryId: id })
      } catch {
        status = 'failed'
      }
      if (status === 'sent') result[delivery.channel]++
      if (status === 'failed') result.failed++
      const { error: finishError } = await supabase.rpc('reminders_finish', { p_secret: secret, p_id: id, p_status: status })
      if (finishError) log.error('[reminders] finish', { code: finishError.code })
    }
  }
  return result
}
