'use server'

import { redirect } from 'next/navigation'
import { isLanguageCode } from '@/lib/config/languages'
import { stopReminderEmails } from '@/lib/reminders/stop'

/**
 * "आठवणीचे ईमेल बंद करा" from a reminder email's link (competitor features stage 7). Deliberately works without
 * signing in (the owner may read the email on another phone): the link's token is signed by the server and names
 * the one account it was made for; the database checks the server secret again. It can only turn emails off.
 */
export async function stopEmailsAction(formData: FormData) {
  const lang = formData.get('lang')
  const language = typeof lang === 'string' && isLanguageCode(lang) ? lang : null
  const ok = await stopReminderEmails(formData.get('t'))
  redirect(`/reminders/stop?${ok ? 'done=1' : 'bad=1'}${language ? `&lang=${language}` : ''}`)
}
