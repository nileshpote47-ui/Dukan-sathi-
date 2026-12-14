'use client'

import { CloudOff, History } from 'lucide-react'
import { useI18n } from '@/lib/i18n/provider'
import { useOnline } from '@/lib/net/online'

/**
 * The line under a writing box that keeps its words on the phone (competitor features stage 15): with no net it says
 * the words are kept here; when kept words came back from an earlier visit it says so, with a button to remove them.
 */
export function DraftNote({ hasText, restored, onDiscard }: { hasText: boolean; restored: boolean; onDiscard: () => void }) {
  const { t } = useI18n()
  const online = useOnline()

  if (!online && hasText) {
    return (
      <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-foreground" data-testid="draft-kept">
        <CloudOff aria-hidden className="size-4 shrink-0" />
        {t('draft.keptOffline')}
      </p>
    )
  }
  if (!restored) return null
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground" data-testid="draft-restored">
      <History aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">{t('draft.restored')}</span>
      <button
        type="button"
        onClick={onDiscard}
        className="min-h-11 rounded-full px-3 font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        {t('draft.clear')}
      </button>
    </p>
  )
}
