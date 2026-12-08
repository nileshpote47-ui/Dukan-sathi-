'use client'

import { Check, Images, ImageOff, ImagePlus, Sparkles } from 'lucide-react'
import { useRef, useState } from 'react'
import { generatePicture } from '@/app/dashboard/media/actions'
import { Button } from '@/components/ui/button'
import { ActionError } from '@/components/billing/action-error'
import type { AspectRatio } from '@/lib/config/media'
import { uploadPhotos } from '@/lib/media/upload-photos'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'
import { StockPhotoSearch, type StockOptions } from './stock-photo-search'

export interface Picture {
  id: string
  url: string | null
  ai: boolean
  /** A Premium AI video clip (shown and used as a moving scene background). */
  video?: boolean
}

interface PicturePickerProps {
  contentId: string
  pictures: Picture[]
  selectedId: string | null
  onSelect: (picture: Picture | null) => void
  /** Called when a new picture was added (uploaded or generated), so parents can share the list. */
  onAdded?: (picture: Picture) => void
  aiAvailable: boolean
  generate: { purpose: 'poster' | 'scene'; aspect_ratio: AspectRatio; template?: string; visual?: string }
  disabled?: boolean
  /** Free stock photos (Pixabay), when configured. */
  stock?: StockOptions
}

/**
 * Choose a picture: none, one of the owner's pictures, new uploads (several at once: all are
 * added, the first is chosen), or (when configured) one AI picture. Uploads and generation happen only on button press; a ref guard stops
 * double submissions while a request is running.
 */
export function PicturePicker({ contentId, pictures, selectedId, onSelect, onAdded, aiAvailable, generate, disabled, stock }: PicturePickerProps) {
  const { t } = useI18n()
  const fileRef = useRef<HTMLInputElement>(null)
  const busyRef = useRef(false)
  const [busy, setBusy] = useState<'upload' | 'generate' | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)
  const [stockOpen, setStockOpen] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)

  async function run(kind: 'upload' | 'generate', task: () => Promise<Picture | null>) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(kind)
    setError(null)
    try {
      const picture = await task()
      if (picture) {
        onAdded?.(picture)
        onSelect(picture)
      }
    } finally {
      busyRef.current = false
      setBusy(null)
    }
  }

  function onFiles(files: FileList | null) {
    const chosen = Array.from(files ?? [])
    if (fileRef.current) fileRef.current.value = ''
    if (!chosen.length) return
    void run('upload', async () => {
      try {
        const result = await uploadPhotos(chosen, { contentId, onProgress: (done, total) => setProgress({ done, total }) })
        if (result.firstError) setError(result.firstError)
        const added = result.uploaded.map((photo) => ({ id: photo.id, url: photo.url, ai: false }))
        // Parents put new pictures first: add the last one first so the chosen order is kept.
        for (const picture of added.slice(1).reverse()) onAdded?.(picture)
        return added[0] ?? null
      } finally {
        setProgress(null)
      }
    })
  }

  function onGenerate() {
    void run('generate', async () => {
      const result = await generatePicture({ content_id: contentId, ...generate })
      if (!result.ok || !result.data) {
        setError(result.ok ? 'errors.saveFailed' : result.error)
        return null
      }
      return { id: result.data.id, url: result.data.url, ai: true }
    })
  }

  const locked = disabled || busy !== null

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label={t('media.picture.title')} className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        <button
          type="button"
          role="radio"
          aria-checked={selectedId === null}
          onClick={() => onSelect(null)}
          disabled={locked}
          className={cn(
            'flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border bg-card p-1 text-center text-xs text-muted-foreground',
            selectedId === null && 'border-primary ring-2 ring-primary',
          )}
        >
          <ImageOff aria-hidden className="size-5" />
          {t('media.picture.none')}
        </button>
        {pictures.map((picture, i) => (
          <button
            key={picture.id}
            type="button"
            role="radio"
            aria-checked={selectedId === picture.id}
            aria-label={t('media.picture.option', { n: i + 1 })}
            onClick={() => onSelect(picture)}
            disabled={locked || !picture.url}
            className={cn('relative aspect-square overflow-hidden rounded-lg border bg-muted', selectedId === picture.id && 'border-primary ring-2 ring-primary')}
          >
            {picture.url && picture.video ? (
              <video src={`${picture.url}#t=1`} muted playsInline preload="metadata" className="size-full object-cover" />
            ) : (
              picture.url && (
                // eslint-disable-next-line @next/next/no-img-element -- private signed URL, not optimisable
                <img src={picture.url} alt="" loading="lazy" className="size-full object-cover" />
              )
            )}
            {picture.ai && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] font-medium text-white">{picture.video ? 'AI ▶' : 'AI'}</span>}
            {selectedId === picture.id && <Check aria-hidden className="absolute top-1 right-1 size-5 rounded-full bg-primary p-0.5 text-primary-foreground" />}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          ref={fileRef}
          type="file"
          // The visible button opens it; not a second tab stop.
          tabIndex={-1}
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          id={`upload-${generate.purpose}`}
          aria-label={t('media.picture.upload')}
          onChange={(e) => onFiles(e.target.files)}
          disabled={locked}
        />
        <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()} loading={busy === 'upload'} disabled={locked}>
          <ImagePlus aria-hidden className="size-4" />
          {busy === 'upload'
            ? progress && progress.total > 1
              ? t('media.picture.uploadingCount', { n: progress.done, total: progress.total })
              : t('media.picture.uploading')
            : t('media.picture.upload')}
        </Button>
        {stock?.available && (
          <Button type="button" variant="secondary" size="sm" onClick={() => setStockOpen((o) => !o)} aria-expanded={stockOpen} disabled={locked}>
            <Images aria-hidden className="size-4" />
            {t('stock.open')}
          </Button>
        )}
        {aiAvailable && (
          <Button type="button" variant="secondary" size="sm" onClick={onGenerate} loading={busy === 'generate'} disabled={locked}>
            <Sparkles aria-hidden className="size-4" />
            {busy === 'generate' ? t('media.picture.generating') : t('media.picture.generate')}
          </Button>
        )}
      </div>
      {stock?.available && stockOpen && (
        <StockPhotoSearch
          contentId={contentId}
          options={stock}
          disabled={locked}
          onPicked={(saved) => {
            const picture = { id: saved.id, url: saved.url, ai: false }
            onAdded?.(picture)
            onSelect(picture)
            setStockOpen(false)
          }}
        />
      )}
      {aiAvailable && <p className="text-xs text-muted-foreground">{t('media.picture.aiHint')}</p>}
      <ActionError messageKey={error} />
    </div>
  )
}
