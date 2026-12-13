import type { Translate } from '@/lib/i18n'
import type { ReminderText } from './messages'

/*
 * The reminder email (competitor features stage 7): one short message in the owner's app language — the shop's
 * name, the end date, the same words as the app's reminder card, one button into the app, and a link to stop
 * reminder emails. Plain inline styles (email apps drop style sheets); every value is escaped.
 */

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ESCAPES[c])

export interface ReminderEmailInput {
  t: Translate
  /** App language code, for the lang attribute. */
  language: string
  text: ReminderText
  /** "The paid year of X's website ends on 20 December 2026." */
  line: string
  /** Absolute link into the app (the reminder's button). */
  appUrl: string
  /** Absolute link to the page that turns reminder emails off. */
  stopUrl: string
  shopName: string
}

export interface ReminderEmail {
  subject: string
  html: string
  text: string
}

export function reminderEmail(input: ReminderEmailInput): ReminderEmail {
  const { t, text } = input
  const subject = `${text.title} · ${input.shopName}`.replace(/\s+/g, ' ').trim().slice(0, 150)
  const e = escapeHtml
  const html = `<!doctype html>
<html lang="${e(input.language)}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(subject)}</title></head>
<body style="margin:0;padding:0;background:#f8f5ee;color:#17201c;font-family:'Noto Sans Devanagari','Noto Sans',Arial,sans-serif;">
<div style="max-width:480px;margin:0 auto;padding:24px 16px;">
<p style="margin:0 0 16px;font-size:14px;font-weight:700;color:#0b6447;">DukaanSathi</p>
<div style="background:#ffffff;border:1px solid #e7dfcf;border-radius:16px;padding:20px;">
<p style="margin:0 0 12px;font-size:16px;">${e(t('remind.email.hello'))}</p>
<h1 style="margin:0 0 12px;font-size:20px;line-height:1.4;">${e(text.title)}</h1>
<p style="margin:0 0 8px;font-size:16px;line-height:1.6;">${e(input.line)}</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.6;">${e(text.body)}</p>
<a href="${e(input.appUrl)}" style="display:inline-block;background:#0b6447;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:12px 20px;border-radius:12px;">${e(text.action)}</a>
<p style="margin:20px 0 0;font-size:14px;line-height:1.6;color:#5b5e55;">${e(t('remind.email.app'))}</p>
</div>
<p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#5b5e55;">${e(t('remind.email.why'))} <a href="${e(input.stopUrl)}" style="color:#0b6447;">${e(t('remind.email.stop'))}</a></p>
</div>
</body>
</html>`
  const plain = [
    t('remind.email.hello'),
    '',
    text.title,
    input.line,
    text.body,
    '',
    `${text.action}: ${input.appUrl}`,
    '',
    t('remind.email.app'),
    '',
    t('remind.email.why'),
    `${t('remind.email.stop')}: ${input.stopUrl}`,
  ].join('\n')
  return { subject, html, text: plain }
}
