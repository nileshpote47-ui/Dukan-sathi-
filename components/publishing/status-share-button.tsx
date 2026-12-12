'use client'

import { CircleCheck, Download, Loader2, Smartphone } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { PublishMediaOption } from '@/lib/data/publish-options'
import { useI18n } from '@/lib/i18n/provider'
import { STATUS_HEIGHT, STATUS_WIDTH, statusFileName, statusLayout } from '@/lib/media/status-image'
import { cn } from '@/lib/utils/cn'

type State = 'idle' | 'preparing' | 'ready' | 'tapAgain' | 'downloaded' | 'shared' | 'failed'

/** Draws the owner's picture on a 9:16 status (whole picture in the middle, blurred copy around it). */
async function statusPicture(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  canvas.width = STATUS_WIDTH
  canvas.height = STATUS_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas')
  const { background, picture } = statusLayout(bitmap.width, bitmap.height)
  ctx.fillStyle = '#111'
  ctx.fillRect(0, 0, STATUS_WIDTH, STATUS_HEIGHT)
  ctx.filter = 'blur(40px) brightness(0.6)'
  ctx.drawImage(bitmap, background.x, background.y, background.width, background.height)
  ctx.filter = 'none'
  // Phones without canvas filters: a plain dark veil keeps the picture in front easy to see.
  ctx.fillStyle = 'rgb(0 0 0 / 0.25)'
  ctx.fillRect(0, 0, STATUS_WIDTH, STATUS_HEIGHT)
  ctx.drawImage(bitmap, picture.x, picture.y, picture.width, picture.height)
  bitmap.close()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no picture'))), 'image/jpeg', 0.9))
}

/** Only what the share needs: the signed link and whether it is a picture or the reel's video. */
type StatusMedia = Pick<PublishMediaOption, 'url' | 'kind'>

async function prepareFile(media: StatusMedia, title: string): Promise<File> {
  const response = await fetch(media.url)
  if (!response.ok) throw new Error('download failed')
  const blob = await response.blob()
  if (media.kind === 'video') return new File([blob], statusFileName(title, 'mp4'), { type: blob.type || 'video/mp4' })
  return new File([await statusPicture(blob)], statusFileName(title, 'jpg'), { type: 'image/jpeg' })
}

/**
 * "स्टेटसला ठेवा" (competitor feature list, stage 1): one tap opens the phone's share menu with the post ready for
 * WhatsApp Status: a poster as a full-screen 9:16 picture (nothing cropped), a reel as its video. The post's
 * WhatsApp text is copied too, so it can be pasted as the status caption. WhatsApp has no way for apps to post a
 * status, so the owner picks WhatsApp → "My status" in the menu; nothing is posted by the app and no credit is used.
 * On a computer (no share menu for files) the status picture is downloaded instead.
 */
export function StatusShareButton({ media, title, text, className }: { media: StatusMedia; title: string; text: string; className?: string }) {
  const { t } = useI18n()
  const [state, setState] = useState<State>('idle')
  const file = useRef<File | null>(null)
  const hintId = useId()

  // Pictures are made ready as soon as the button shows, so the share menu opens straight from the tap (phones
  // only open it right after a tap). Videos are larger and are fetched on the tap.
  useEffect(() => {
    if (media.kind !== 'image') return
    let active = true
    prepareFile(media, title)
      .then((f) => {
        if (active) {
          file.current = f
          setState((s) => (s === 'idle' || s === 'preparing' ? 'ready' : s))
        }
      })
      .catch(() => active && setState('failed'))
    return () => {
      active = false
    }
  }, [media, title])

  const copyText = async () => {
    if (!text.trim()) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Clipboard blocked: the text is still sent with the share menu.
    }
  }

  const download = (f: File) => {
    const url = URL.createObjectURL(f)
    const a = document.createElement('a')
    a.href = url
    a.download = f.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    setState('downloaded')
  }

  const share = async () => {
    try {
      if (!file.current) {
        setState('preparing')
        file.current = await prepareFile(media, title)
      }
    } catch {
      setState('failed')
      return
    }
    const f = file.current
    void copyText()
    if (!navigator.canShare?.({ files: [f] })) return download(f)
    try {
      await navigator.share({ files: [f], text: text || undefined })
      setState('shared')
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return setState('ready') // the owner closed the menu
      // The phone only opens the menu right after a tap; the video took longer to fetch: one more tap.
      if (e instanceof DOMException && e.name === 'NotAllowedError') return setState('tapAgain')
      download(f)
    }
  }

  const busy = state === 'preparing' || (media.kind === 'image' && state === 'idle')
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <Button type="button" variant="secondary" size="lg" className="w-full rounded-2xl px-3 whitespace-nowrap" onClick={share} disabled={busy || state === 'failed'} aria-describedby={hintId}>
        {busy ? <Loader2 aria-hidden className="size-5 animate-spin" /> : state === 'downloaded' ? <Download aria-hidden className="size-5" /> : state === 'shared' ? <CircleCheck aria-hidden className="size-5" /> : <Smartphone aria-hidden className="size-5" />}
        {t(state === 'tapAgain' ? 'statusShare.tapAgain' : busy ? 'statusShare.preparing' : 'statusShare.button')}
      </Button>
      <p id={hintId} aria-live="polite" className="text-xs text-muted-foreground">
        {t(state === 'failed' ? 'statusShare.failed' : state === 'downloaded' ? 'statusShare.downloaded' : 'statusShare.hint')}
      </p>
    </div>
  )
}
