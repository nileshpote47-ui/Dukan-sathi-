'use client'

import { useState, useTransition } from 'react'
import { PhotoPickerField } from '@/components/ui/photo-picker'
import { LOGO_MAX_SIZE } from '@/lib/config/brand-kit'
import { resizeLogo } from '@/lib/media/browser-image'
import { useI18n } from '@/lib/i18n/provider'
import type { StepLinks } from '@/lib/profile/journey'
import { removeShopPhotoAction, uploadProfilePictureAction } from '@/app/profile/actions'
import { StepShell } from './step-shell'
import { useStepSave } from './use-step-save'

/** Step 6: the shop's photo or logo, saved as soon as it is picked (camera or gallery). */
export function PhotoStep({ links, currentUrl }: { links: StepLinks; currentUrl: string | null }) {
  const { t } = useI18n()
  const step = useStepSave()
  const [busy, startUpload] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<boolean>(Boolean(currentUrl))

  const pick = (file: File | null) => {
    setError(null)
    startUpload(async () => {
      if (!file) {
        const result = await removeShopPhotoAction()
        if (result.ok) setSaved(false)
        else setError(t(result.error))
        return
      }
      const blob = await resizeLogo(file, LOGO_MAX_SIZE).catch(() => null)
      if (!blob) {
        setError(t('media.error.pictureLoad'))
        return
      }
      const form = new FormData()
      form.set('purpose', 'shop')
      form.set('file', blob, 'shop.png')
      const result = await uploadProfilePictureAction(form)
      if (result.ok) setSaved(true)
      else setError(t(result.error))
    })
  }

  return (
    <StepShell links={links} title={t('profile.photo.title')} help={t('profile.photo.help')} onSubmit={() => step.go(links.nextHref)} pending={step.pending || busy}>
      <PhotoPickerField
        label={t('profile.photo.pick')}
        help={t('profile.photo.pickHelp')}
        changeLabel={t('common.change')}
        removeLabel={t('common.remove')}
        currentUrl={currentUrl}
        onPick={pick}
        busy={busy}
        error={error}
      />
      <p role="status" className="text-sm font-medium text-success">
        {saved && !busy && !error ? t('profile.photo.saved') : ''}
      </p>
    </StepShell>
  )
}
