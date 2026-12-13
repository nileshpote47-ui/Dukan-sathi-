import type { Metadata } from 'next'
import { BellOff } from 'lucide-react'
import Link from 'next/link'
import { Logo } from '@/components/layout/logo'
import { Button, buttonVariants } from '@/components/ui/button'
import { ConfirmationState, ErrorState } from '@/components/ui/states'
import { isLanguageCode } from '@/lib/config/languages'
import { getTranslator } from '@/lib/i18n'
import { getPublicPageLanguage } from '@/lib/i18n/public-language'
import { isStopLink } from '@/lib/reminders/stop'
import { stopEmailsAction } from './actions'

export const metadata: Metadata = { title: 'Reminder emails', robots: { index: false, follow: false } }

/*
 * The page a reminder email's "stop" link opens (competitor features stage 7). Opening it changes nothing (link
 * checkers open links too); the owner taps the button to turn reminder emails off. Reminders in the app stay.
 */
export default async function StopRemindersPage({ searchParams }: PageProps<'/reminders/stop'>) {
  const params = await searchParams
  const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : undefined)
  const lang = one(params.lang)
  const language = lang && isLanguageCode(lang) ? lang : (await getPublicPageLanguage()).locale
  const t = getTranslator(language)
  const token = one(params.t)
  const done = one(params.done) === '1'
  // A link we did not make (cut short, changed) says so at once; checking it changes nothing.
  const bad = one(params.bad) === '1' || (!done && !isStopLink(token))

  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-8">
      <Logo />
      <main className="mt-8 w-full max-w-md rounded-2xl border border-border bg-card">
        {done ? (
          <ConfirmationState title={t('remind.stop.done')} body={t('remind.stop.doneBody')} />
        ) : bad ? (
          <ErrorState
            title={t('remind.stop.bad')}
            body={t('remind.stop.badBody')}
            action={
              <Link href="/dashboard/settings" className={buttonVariants()}>
                {t('remind.stop.settings')}
              </Link>
            }
          />
        ) : (
          <form action={stopEmailsAction} className="flex flex-col items-center gap-4 px-6 py-8 text-center">
            <BellOff aria-hidden className="size-10 text-muted-foreground" />
            <h1 className="font-display text-xl font-bold">{t('remind.stop.title')}</h1>
            <p className="text-base text-muted-foreground">{t('remind.stop.body')}</p>
            <input type="hidden" name="t" value={token} />
            <input type="hidden" name="lang" value={language} />
            <Button type="submit" size="lg">
              {t('remind.stop.button')}
            </Button>
          </form>
        )}
      </main>
    </div>
  )
}
