import { redirect } from 'next/navigation'
import { getBusiness, requireUser } from '@/lib/auth/dal'
import { PROFILE_PREVIEW } from '@/lib/config/profile-steps'
import { countOfferings } from '@/lib/data/offerings'
import { liteModeEnabled } from '@/lib/modes/mode'
import { stepHref } from '@/lib/profile/journey'
import { profileProgress } from '@/lib/profile/progress'

/** /profile continues where the owner stopped: the first open question, else the preview. */
export default async function ProfileIndexPage() {
  if (!liteModeEnabled()) redirect('/onboarding')
  await requireUser()
  const business = await getBusiness()
  if (!business) redirect(stepHref('name'))
  const progress = profileProgress({ business, offeringsCount: await countOfferings() })
  redirect(stepHref(progress.next ?? PROFILE_PREVIEW))
}
