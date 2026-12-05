import { afterEach, describe, expect, it, vi } from 'vitest'
import { UPLOAD_BATCH_MAX } from '@/lib/config/media'
import { createTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'

const uploadPicture = vi.fn()
vi.mock('@/app/dashboard/media/actions', () => ({ uploadPicture: (form: FormData) => uploadPicture(form) }))
vi.mock('@/lib/media/browser-image', () => ({
  resizeForUpload: async (file: Blob) => {
    if ((file as File).name.startsWith('bad')) throw new Error('not an image')
    return new Blob(['jpeg'], { type: 'image/jpeg' })
  },
}))

const { photoBatchMessage, uploadPhotos } = await import('@/lib/media/upload-photos')
const t = createTranslator(en)
const file = (name: string) => new File(['x'], name, { type: 'image/png' })

afterEach(() => uploadPicture.mockReset())

describe('several photos at once (owner\'s request 2026-12-05)', () => {
  it('uploads each photo on its own, in order, and reports progress', async () => {
    uploadPicture.mockImplementation(async () => ({ ok: true, data: { id: `id-${uploadPicture.mock.calls.length}`, url: null } }))
    const progress: string[] = []
    const result = await uploadPhotos([file('a.png'), file('b.png'), file('c.png')], { contentId: 'c1', onProgress: (d, total) => progress.push(`${d}/${total}`) })
    expect(result.uploaded.map((p) => p.id)).toEqual(['id-1', 'id-2', 'id-3'])
    expect(progress).toEqual(['1/3', '2/3', '3/3'])
    const form = uploadPicture.mock.calls[0][0] as FormData
    expect(form.get('content_id')).toBe('c1')
    expect(photoBatchMessage(result, t)).toEqual({ ok: true, text: '3 photos uploaded.' })
  })

  it('keeps going when one photo fails and says so', async () => {
    uploadPicture.mockResolvedValueOnce({ ok: true, data: { id: 'a', url: null } }).mockResolvedValueOnce({ ok: false, error: 'media.error.tooLarge' })
    const result = await uploadPhotos([file('a.png'), file('bad.png'), file('c.png')])
    expect(result).toMatchObject({ failed: 2, firstError: 'media.error.notImage' })
    expect(result.uploaded).toHaveLength(1)
    const message = photoBatchMessage(result, t)
    expect(message.ok).toBe(false)
    expect(message.text).toContain('1 of 3 photos uploaded.')
  })

  it(`takes at most ${UPLOAD_BATCH_MAX} photos at a time`, async () => {
    uploadPicture.mockResolvedValue({ ok: true, data: { id: 'x', url: null } })
    const result = await uploadPhotos(Array.from({ length: UPLOAD_BATCH_MAX + 2 }, (_, i) => file(`p${i}.png`)))
    expect(uploadPicture).toHaveBeenCalledTimes(UPLOAD_BATCH_MAX)
    expect(result.skipped).toBe(2)
    expect(photoBatchMessage(result, t).text).toContain(`Up to ${UPLOAD_BATCH_MAX} photos at a time`)
  })

  it('shows the reason when nothing could be uploaded', async () => {
    const result = await uploadPhotos([file('bad.png')])
    expect(photoBatchMessage(result, t)).toEqual({ ok: false, text: en['media.error.notImage'] })
  })
})
