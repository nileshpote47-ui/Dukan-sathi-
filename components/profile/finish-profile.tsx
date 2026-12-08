'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { FormError } from '@/components/ui/states'
import { BottomActionBar } from '@/components/ui/step-screen'
import { useI18n } from '@/lib/i18n/provider'
import { finishProfileAction } from '@/app/profile/actions'

/** "बरोबर आहे, पुढे चला": the profile is already saved; this opens the app (माझा सेटअप). */
export function FinishProfile() {
  const { t } = useI18n()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  return (
    <>
      <FormError message={error} />
      <BottomActionBar className="mt-auto">
        <Button
          size="xl"
          fullWidth
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await finishProfileAction() // redirects to /dashboard when it worked
              if (result && !result.ok) setError(t(result.error))
            })
          }
        >
          {t('profile.preview.confirm')}
        </Button>
      </BottomActionBar>
    </>
  )
}
