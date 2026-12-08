'use client'

import { Camera, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { MEDIA_MIME_TYPES } from '@/lib/config/media'
import { cn } from '@/lib/utils/cn'
import { Button } from './button'
import { Spinner } from './spinner'

interface PhotoPickerFieldProps {
  /** e.g. "दुकानाचा फोटो". */
  label: string
  /** One line, e.g. "कॅमेऱ्याने काढा किंवा गॅलरीतून निवडा". */
  help?: string
  changeLabel: string
  removeLabel: string
  /** A picture that is already saved (signed URL). */
  currentUrl?: string | null
  /** Called with the chosen file, or null when the owner removes it. The caller checks and uploads it. */
  onPick: (file: File | null) => void
  /** Uploading or checking: shows a spinner and blocks another pick. */
  busy?: boolean
  error?: string | null
  className?: string
}

/**
 * One big tap target to take a photo or choose one from the gallery (phones offer both for `image/*`),
 * with a preview, "बदला" and "काढा". It only picks: sizing, checking and storing stay with the caller.
 */
export function PhotoPickerField({ label, help, changeLabel, removeLabel, currentUrl, onPick, busy = false, error, className }: PhotoPickerFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()
  const [localUrl, setLocalUrl] = useState<string | null>(null)
  const preview = localUrl ?? currentUrl ?? null

  useEffect(() => () => {
    if (localUrl) URL.revokeObjectURL(localUrl)
  }, [localUrl])

  function choose(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    setLocalUrl(URL.createObjectURL(file))
    onPick(file)
    if (inputRef.current) inputRef.current.value = ''
  }

  const open = () => {
    if (!busy) inputRef.current?.click()
  }

  return (
    <div className={className}>
      {/* The visible buttons open this input; it is not a tab stop of its own. */}
      <input ref={inputRef} type="file" accept={MEDIA_MIME_TYPES.join(',')} tabIndex={-1} aria-label={label} className="sr-only" onChange={(e) => choose(e.target.files)} />
      {preview ? (
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-3">
          <span className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview or a short-lived signed URL */}
            <img src={preview} alt={label} className="size-full object-cover" />
            {busy && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                <Spinner className="size-6" />
              </span>
            )}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="font-semibold">{label}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={open} disabled={busy}>
                <RefreshCw aria-hidden className="size-4" />
                {changeLabel}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="text-destructive"
                disabled={busy}
                onClick={() => {
                  setLocalUrl(null)
                  onPick(null)
                }}
              >
                <Trash2 aria-hidden className="size-4" />
                {removeLabel}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          disabled={busy}
          aria-describedby={help ? `${id}-help` : undefined}
          className={cn(
            'flex min-h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 bg-primary-soft/40 p-4 text-center transition',
            'hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60',
          )}
        >
          <span aria-hidden className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
            {busy ? <Spinner className="size-6" /> : <Camera className="size-7" />}
          </span>
          <span className="text-lg font-semibold">{label}</span>
          {help && (
            <span id={`${id}-help`} className="text-sm text-muted-foreground">
              {help}
            </span>
          )}
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
