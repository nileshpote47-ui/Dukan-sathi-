import { exampleGroupFor } from '@/lib/config/category-examples'
import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from '@/lib/config/languages'
import { getTranslator } from '@/lib/i18n'
import { presentIdeas } from '@/lib/ideas/present'
import { ideasForToday } from '@/lib/ideas/today'
import { istDateKey } from '@/lib/utils/datetime'
import type { PushPayload } from '@/services/push/types'

/*
 * The words of the daily post reminder (competitor features stage 9, owner's choice 2026-12-13). Pure: what Home
 * shows at that moment, nothing invented. When the owner has a ready post (their own saved post, picked by
 * daily_post_due() with the same rule as Home), the notification names it; otherwise it gives today's idea from the
 * app's fixed list (festivals first, then everyday ideas for the shop's kind), the same idea Home shows. Tapping
 * it opens Home. No AI, no credits.
 */

/** One row of daily_post_due(). `push` is a JSON array of the owner's phones. */
export interface DailyPostRow {
  business_id: string
  owner_id: string
  language: string | null
  category: string | null
  day_start: string
  ready_title: string | null
  push: unknown
}

/** The owner's own post title, kept short for a notification (the phone cuts long lines anyway). */
const TITLE_MAX = 80

function shortTitle(title: string): string {
  const clean = title.replace(/\s+/g, ' ').trim()
  return clean.length > TITLE_MAX ? `${clean.slice(0, TITLE_MAX - 1).trimEnd()}…` : clean
}

export function dailyPostMessage(row: Pick<DailyPostRow, 'language' | 'category' | 'ready_title'>, now: Date): PushPayload | null {
  const language: LanguageCode = row.language && isLanguageCode(row.language) ? row.language : DEFAULT_LANGUAGE
  const t = getTranslator(language)
  const base = { url: '/dashboard', tag: 'daily-post', lang: language }
  const ready = row.ready_title ? shortTitle(row.ready_title) : ''
  if (ready) return { ...base, title: t('daily.push.readyTitle'), body: t('daily.push.readyBody', { title: ready }) }
  const idea = presentIdeas(ideasForToday(istDateKey(now), exampleGroupFor(row.category)), t)[0]
  if (!idea) return null
  return { ...base, title: t('daily.push.ideaTitle'), body: t('daily.push.ideaBody', { idea: idea.title }) }
}
