'use client'

import Link from 'next/link'
import type { FormEvent, ReactNode } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { FormError } from '@/components/ui/states'
import { BottomActionBar, StepHeader } from '@/components/ui/step-screen'
import { useI18n } from '@/lib/i18n/provider'
import type { StepLinks } from '@/lib/profile/journey'

interface StepShellProps {
  links: StepLinks
  title: string
  help?: string
  /** The step's own saving; the shell only shows the buttons. */
  onSubmit: () => void
  pending: boolean
  error?: string | null
  /** Default "पुढे". */
  nextLabel?: string
  children: ReactNode
}

/**
 * One question per screen: "पायरी 4 / 9" with a bar, the question, one helping line, the answer and, within thumb
 * reach, [मागे] [नंतर करतो] and the big "पुढे" (which saves first).
 */
export function StepShell({ links, title, help, onSubmit, pending, error, nextLabel, children }: StepShellProps) {
  const { t } = useI18n()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!pending) onSubmit()
  }
  return (
    <form onSubmit={submit} noValidate aria-labelledby="step-title" className="flex flex-1 flex-col gap-5">
      <StepHeader
        current={links.number}
        total={links.total}
        stepLabel={t('common.stepOf', { current: links.number, total: links.total })}
        title={title}
        help={help}
        titleId="step-title"
      />
      {children}
      <FormError message={error ?? null} />
      {/* mt-auto: on a short screen the buttons still sit at the bottom, within thumb reach. */}
      <BottomActionBar className="mt-auto">
        {(links.backHref || links.laterHref) && (
          <div className="flex items-center justify-between gap-3">
            {links.backHref ? (
              <Link href={links.backHref} className={buttonVariants({ variant: 'secondary' })} aria-disabled={pending}>
                {t('common.back')}
              </Link>
            ) : (
              <span />
            )}
            {links.laterHref && (
              <Link href={links.laterHref} className={buttonVariants({ variant: 'ghost' })} aria-disabled={pending}>
                {t('profile.later')}
              </Link>
            )}
          </div>
        )}
        <Button type="submit" size="xl" fullWidth loading={pending}>
          {pending ? t('common.saving') : (nextLabel ?? t('common.next'))}
        </Button>
      </BottomActionBar>
    </form>
  )
}

/** A required answer: marked next to its label so the owner knows what cannot be skipped. */
export function RequiredMark() {
  const { t } = useI18n()
  return <span className="ml-1.5 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-foreground">{t('profile.required')}</span>
}
