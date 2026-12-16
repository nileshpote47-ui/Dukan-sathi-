'use client'

import { CheckCircle2, MessageCircle } from 'lucide-react'
import { useActionState, useId, useState } from 'react'
import { joinShopAction, type JoinState } from '@/app/j/[code]/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { JOIN_NAME_MAX, type JoinOutcome } from '@/lib/config/join'
import { browserOffline } from '@/lib/net/online'

/** The join page's words, already in the shop's language (a public page loads no dictionary). */
export interface JoinWords {
  phone: string
  phoneHelp: string
  name: string
  submit: string
  sending: string
  consent: string
  joinedTitle: string
  joinedBody: string
  sayHello: string
  sayHelloHelp: string
  badPhone: string
  badName: string
  full: string
  limited: string
  unavailable: string
  offline: string
  gone: string
}

const PROBLEM: Partial<Record<JoinOutcome, keyof JoinWords>> = {
  bad_phone: 'badPhone',
  bad_name: 'badName',
  full: 'full',
  limited: 'limited',
  unavailable: 'unavailable',
  offline: 'offline',
  invalid: 'gone',
}

/**
 * The customer's yes on the shop's join page (competitor features stage 33): their own number (and name, if they
 * like) and one button. Saved only on the server; after joining, an optional hello on WhatsApp to the shop.
 */
export function JoinForm({ code, words, helloLink }: { code: string; words: JoinWords; helloLink: string | null }) {
  const id = useId()
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [state, formAction, pending] = useActionState(async (previous: JoinState, formData: FormData): Promise<JoinState> => {
    if (browserOffline()) return { outcome: 'offline' }
    try {
      return await joinShopAction(previous, formData)
    } catch {
      return { outcome: browserOffline() ? 'offline' : 'unavailable' }
    }
  }, { outcome: null })

  const hello = helloLink ? (
    <a
      href={helloLink}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1f8f4e] px-4 text-base font-semibold text-white hover:bg-[#187a42]"
      data-testid="join-hello"
    >
      <MessageCircle aria-hidden className="size-5" />
      {words.sayHello}
    </a>
  ) : null

  if (state.outcome === 'joined') {
    return (
      <div className="flex flex-col gap-4" role="status" data-testid="join-done">
        <p className="flex items-center gap-2 font-display text-xl font-bold text-primary">
          <CheckCircle2 aria-hidden className="size-7 shrink-0" />
          {words.joinedTitle}
        </p>
        <p className="text-base">{words.joinedBody}</p>
        {hello}
        {hello && <p className="text-sm text-muted-foreground">{words.sayHelloHelp}</p>}
      </div>
    )
  }

  const problemKey = state.outcome ? PROBLEM[state.outcome] : undefined
  const problem = problemKey ? words[problemKey] : null
  const phoneError = state.outcome === 'bad_phone'
  const nameError = state.outcome === 'bad_name'

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="code" value={code} />
      {/* People never see or fill this; scripts do. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-phone`} className="text-base font-semibold">
          {words.phone}
        </label>
        <Input
          id={`${id}-phone`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          maxLength={20}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={phoneError || undefined}
          aria-describedby={`${id}-phone-help`}
          className="h-12 text-lg"
          data-testid="join-phone"
        />
        <p id={`${id}-phone-help`} className="text-sm text-muted-foreground">
          {words.phoneHelp}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-name`} className="text-base font-semibold">
          {words.name}
        </label>
        <Input
          id={`${id}-name`}
          name="name"
          type="text"
          autoComplete="name"
          maxLength={JOIN_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={nameError || undefined}
          className="h-12 text-lg"
          data-testid="join-name"
        />
      </div>

      {problem && (
        <p role="alert" className="rounded-2xl bg-destructive/10 p-3 text-sm font-semibold text-destructive" data-testid="join-problem">
          {problem}
        </p>
      )}

      <Button type="submit" size="lg" className="h-14 w-full rounded-2xl text-lg" loading={pending} data-testid="join-submit">
        {pending ? words.sending : words.submit}
      </Button>
      <p className="text-sm text-muted-foreground">{words.consent}</p>
      {(state.outcome === 'full' || state.outcome === 'unavailable') && hello}
    </form>
  )
}
