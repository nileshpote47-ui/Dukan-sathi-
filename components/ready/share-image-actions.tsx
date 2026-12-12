'use client'

import { CircleCheck, Download, Loader2, MessageCircle } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { READY_PICTURE_SIZE_KEYS, type ReadyPictureSize } from '@/lib/config/ready'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'

type State = 'idle' | 'shared' | 'downloaded'

function download(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * Share a ready picture from the owner's own phone (owner's decision 2026-12-12: phone share only): the share menu
 * opens with the picture (WhatsApp → a person, a group or "My status"); a computer downloads it. The app posts
 * nothing and uses no credit. The picture is made before the tap, so the menu opens straight from it.
 */
export function ShareImageActions({ file, text }: { file: File | null; text?: string }) {
  const { t } = useI18n()
  const [state, setState] = useState<State>('idle')
  const hintId = useId()

  const save = () => {
    if (!file) return
    download(file)
    setState('downloaded')
  }

  const share = async () => {
    if (!file) return
    if (!navigator.canShare?.({ files: [file] })) return save()
    try {
      await navigator.share({ files: [file], text: text || undefined })
      setState('shared')
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return // the owner closed the menu
      save()
    }
  }

  const hint: MessageKey = !file ? 'ready.share.preparing' : state === 'downloaded' ? 'ready.share.downloaded' : state === 'shared' ? 'ready.share.shared' : 'ready.share.hint'
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[3fr_2fr] gap-3">
        <Button variant="accent" size="lg" className="w-full rounded-2xl px-3 whitespace-nowrap" onClick={share} disabled={!file} aria-describedby={hintId}>
          {!file ? <Loader2 aria-hidden className="size-5 animate-spin" /> : state === 'shared' ? <CircleCheck aria-hidden className="size-5" /> : <MessageCircle aria-hidden className="size-5" />}
          {t('ready.share.button')}
        </Button>
        <Button variant="secondary" size="lg" className="w-full rounded-2xl px-3 whitespace-nowrap" onClick={save} disabled={!file}>
          <Download aria-hidden className="size-5" />
          {t('ready.share.download')}
        </Button>
      </div>
      <p id={hintId} aria-live="polite" className="text-xs text-muted-foreground">
        {t(hint)}
      </p>
    </div>
  )
}

/** Post (4:5) or full-screen status (9:16). */
export function SizeChips({ value, onChange }: { value: ReadyPictureSize; onChange: (size: ReadyPictureSize) => void }) {
  const { t } = useI18n()
  return (
    <div role="group" aria-label={t('ready.size.label')} className="flex flex-wrap gap-2">
      {READY_PICTURE_SIZE_KEYS.map((size) => (
        <Chip key={size} selected={value === size} onClick={() => onChange(size)}>
          {t(`ready.size.${size}` as MessageKey)}
        </Chip>
      ))}
    </div>
  )
}
