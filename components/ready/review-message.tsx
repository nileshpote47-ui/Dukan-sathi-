'use client'

import { useId, useState } from 'react'
import { SharePostActions } from '@/components/lite/share-post-actions'
import { Textarea } from '@/components/ui/input'
import { useI18n } from '@/lib/i18n/provider'

/**
 * "ग्राहकांना review मागा" (competitor features stage 2): a ready WhatsApp message with the owner's saved Google review
 * link. The owner can change the words before sending (nothing is saved); WhatsApp opens on their own phone and the
 * app sends nothing itself.
 */
export function ReviewMessage({ initial }: { initial: string }) {
  const { t } = useI18n()
  const [text, setText] = useState(initial)
  const id = useId()
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={id} className="text-sm font-semibold">
        {t('ready.review.label')}
      </label>
      <Textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={7} maxLength={1000} />
      <SharePostActions text={text} />
      <p className="text-xs text-muted-foreground">{t('ready.review.hint')}</p>
    </div>
  )
}
