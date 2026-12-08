'use client'

import { ImagePlus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { photoBatchMessage, uploadPhotos } from '@/lib/media/upload-photos'
import { useI18n } from '@/lib/i18n/provider'

/** Upload one or more photos to the media library (resized in the browser, each checked on the server). */
export function UploadPictureButton() {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const busyRef = useRef(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)

  async function onFiles(files: FileList | null) {
    if (!files?.length || busyRef.current) return
    busyRef.current = true
    try {
      const result = await uploadPhotos(files, { onProgress: (done, total) => setProgress({ done, total }) })
      const message = photoBatchMessage(result, t)
      if (message.ok) toast.success(message.text)
      else toast.error(message.text)
      if (result.uploaded.length) router.refresh()
    } finally {
      busyRef.current = false
      setProgress(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        // The visible button opens it; not a second tab stop.
        tabIndex={-1}
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        aria-label={t('media.picture.upload')}
        onChange={(e) => onFiles(e.target.files)}
      />
      <Button type="button" onClick={() => inputRef.current?.click()} loading={progress !== null}>
        <ImagePlus aria-hidden className="size-4" />
        {progress
          ? progress.total > 1
            ? t('media.picture.uploadingCount', { n: progress.done, total: progress.total })
            : t('media.picture.uploading')
          : t('media.picture.upload')}
      </Button>
    </>
  )
}
