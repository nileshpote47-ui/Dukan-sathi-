import 'server-only'
import { ArrowRight, Sparkles } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { switchModeAction } from '@/app/dashboard/mode-actions'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { countOfferings } from '@/lib/data/offerings'
import { getTranslator } from '@/lib/i18n'
import { getModeState } from '@/lib/modes/mode'
import { profileProgress } from '@/lib/profile/progress'
import { cn } from '@/lib/utils/cn'
import { OpenProButton } from './open-pro-button'

/**
 * Pro pages opened in Lite (Phase 10, Stage C; master prompt 6): never a broken page, a short
 * "हे Pro मध्ये आहे" screen with the right next step. Usage at the top of a Pro page:
 *   const gate = await proOnly(); if (gate) return gate
 * Mode is a view, not a permission: background work (posts, Autopilot, billing) runs in both modes.
 */
export async function proOnly(): Promise<ReactNode | null> {
  const state = await getModeState()
  if (state.mode === 'PRO') return null
  return <ProGate switchAvailable={state.switchAvailable} />
}

async function ProGate({ switchAvailable }: { switchAvailable: boolean }) {
  const [{ business, profile }, offeringsCount] = await Promise.all([requireOnboardedBusiness(), countOfferings()])
  const t = getTranslator(profile?.preferred_language)
  const next = profileProgress({ business, offeringsCount }).next

  return (
    <section aria-labelledby="pro-gate-title" className="mx-auto flex max-w-md flex-col items-center gap-4 py-8 text-center">
      <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
        <Sparkles className="size-8" />
      </span>
      <h1 id="pro-gate-title" className="font-display text-2xl font-bold">
        {t('proGate.title')}
      </h1>
      <p className="text-base text-muted-foreground">{t(switchAvailable ? 'proGate.bodySwitch' : 'proGate.bodySetup')}</p>
      <div className="mt-2 flex w-full flex-col gap-3">
        {switchAvailable ? (
          <OpenProButton action={switchModeAction} label={t('proGate.openPro')} />
        ) : (
          <Link href={next ? `/profile/${next}` : '/dashboard'} className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
            {t(next ? 'proGate.continueProfile' : 'proGate.goSetup')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        )}
        {(switchAvailable || next) && (
          <Link href="/dashboard" className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full rounded-2xl')}>
            {t('proGate.goSetup')}
          </Link>
        )}
      </div>
    </section>
  )
}
