import { uploadPicture } from '@/app/dashboard/media/actions'
import { UPLOAD_BATCH_MAX } from '@/lib/config/media'
import type { MessageKey, Translate } from '@/lib/i18n'
import { resizeForUpload } from './browser-image'

/*
 * Browser-only: upload several photos the owner chose at once. Each photo is resized and sent
 * on its own (Server Action bodies are limited to 4 MB), one after another, and checked again
 * on the server. One photo failing does not stop the others.
 */

export interface UploadedPhoto {
  id: string
  url: string | null
}

export interface PhotoBatchResult {
  uploaded: UploadedPhoto[]
  /** Photos that could not be uploaded, with the first reason (for the message). */
  failed: number
  firstError: MessageKey | null
  /** Photos left out because more than UPLOAD_BATCH_MAX were chosen. */
  skipped: number
}

export async function uploadPhotos(
  files: FileList | File[] | null | undefined,
  options: { contentId?: string; onProgress?: (done: number, total: number) => void } = {},
): Promise<PhotoBatchResult> {
  const all = Array.from(files ?? [])
  const chosen = all.slice(0, UPLOAD_BATCH_MAX)
  const result: PhotoBatchResult = { uploaded: [], failed: 0, firstError: null, skipped: all.length - chosen.length }
  const fail = (error: MessageKey) => {
    result.failed += 1
    result.firstError ??= error
  }

  for (const [index, file] of chosen.entries()) {
    options.onProgress?.(index + 1, chosen.length)
    let blob: Blob
    try {
      blob = await resizeForUpload(file)
    } catch {
      fail('media.error.notImage')
      continue
    }
    const form = new FormData()
    form.set('file', blob, 'photo.jpg')
    if (options.contentId) form.set('content_id', options.contentId)
    try {
      const saved = await uploadPicture(form)
      if (saved.ok && saved.data) result.uploaded.push(saved.data)
      else fail(saved.ok ? 'errors.saveFailed' : saved.error)
    } catch {
      fail('media.error.uploadFailed')
    }
  }
  return result
}

/** One short message for the owner after a batch: what was saved and, if needed, why some were not. */
export function photoBatchMessage(r: PhotoBatchResult, t: Translate): { ok: boolean; text: string } {
  const total = r.uploaded.length + r.failed
  if (r.uploaded.length === 0) return { ok: false, text: t(r.firstError ?? 'errors.saveFailed') }
  const limit = r.skipped > 0 ? ` ${t('media.uploadLimit', { max: UPLOAD_BATCH_MAX })}` : ''
  if (r.failed > 0) {
    return { ok: false, text: `${t('media.uploadedSome', { n: r.uploaded.length, total })} ${t(r.firstError ?? 'errors.saveFailed')}${limit}` }
  }
  return { ok: true, text: (r.uploaded.length === 1 ? t('media.uploaded') : t('media.uploadedMany', { n: r.uploaded.length })) + limit }
}
