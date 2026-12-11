'use client'

import { BadgeCheck, Globe } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { useI18n } from '@/lib/i18n/provider'
import { approveWebsiteAction, publishWebsiteAction } from '@/app/dashboard/setup/actions'

/** "हे बरोबर आहे" on the preview: freezes what the public page will show. Nothing goes public here. */
export function ApproveWebsiteButton({ again }: { again: boolean }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      size="xl"
      fullWidth
      className="rounded-2xl"
      loading={pending}
      onClick={() =>
        start(async () => {
          const result = await approveWebsiteAction()
          if (!result.ok) {
            toast.error(t(result.error))
            return
          }
          toast.success(t('setup.website.approved'))
          router.push('/dashboard/setup/website')
          router.refresh()
        })
      }
    >
      <BadgeCheck aria-hidden className="size-5" />
      {t(again ? 'setup.website.approveAgain' : 'setup.website.approve')}
    </Button>
  )
}

/** "लोकांना दाखवा": puts the approved page online (Automatic setup only; checked on the server and in the database). */
export function PublishWebsiteButton() {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      variant="accent"
      size="xl"
      fullWidth
      className="rounded-2xl"
      loading={pending}
      onClick={() =>
        start(async () => {
          const result = await publishWebsiteAction()
          if (!result.ok) {
            toast.error(t(result.error))
            return
          }
          toast.success(t('setup.website.published'))
          router.refresh()
        })
      }
    >
      <Globe aria-hidden className="size-5" />
      {t('setup.website.publish')}
    </Button>
  )
}
