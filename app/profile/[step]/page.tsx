import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { AddressStep } from '@/components/profile/address-step'
import { CategoryStep, ContactStep, LanguageStep, NameStep } from '@/components/profile/basic-steps'
import { DescriptionStep } from '@/components/profile/description-step'
import { FinishProfile } from '@/components/profile/finish-profile'
import { HoursStep } from '@/components/profile/hours-step'
import { OfferingsStep } from '@/components/profile/offerings-step'
import { PhotoStep } from '@/components/profile/photo-step'
import { ProfileSummary } from '@/components/profile/profile-summary'
import { getBusiness, getProfile, requireUser } from '@/lib/auth/dal'
import { localMobileDigits } from '@/lib/auth/phone'
import { isBusinessCategory } from '@/lib/config/categories'
import { isLanguageCode } from '@/lib/config/languages'
import { defaultOfferingKind } from '@/lib/config/offerings'
import { PROFILE_PREVIEW, isProfileStep, isRequiredProfileStep } from '@/lib/config/profile-steps'
import { getAssetUrls } from '@/lib/data/media'
import { countOfferings, listOfferingsWithPhotos } from '@/lib/data/offerings'
import { getTranslator } from '@/lib/i18n'
import { profileJourneyEnabled } from '@/lib/config/onboarding'
import { parseReturnTo, stepHref, stepLinks } from '@/lib/profile/journey'
import { journeyLocale } from '@/lib/profile/locale'
import { profileProgress } from '@/lib/profile/progress'
import { intlLocale } from '@/lib/utils/datetime'
import { weeklyHoursSchema } from '@/lib/validation/profile'
import { isAIConfigured } from '@/services/ai/provider'

export const metadata: Metadata = { title: 'Shop profile' }

/**
 * One screen of "माझ्या दुकानाची माहिती" (Phase 10, Stage C), or the preview. Until a shop exists only the name and
 * category screens open; the optional screens and the preview open once the five required answers are saved.
 */
export default async function ProfileStepPage({ params, searchParams }: PageProps<'/profile/[step]'>) {
  // The profile journey is switched on per server (LITE_MODE); otherwise sign-up keeps the older wizard.
  if (!profileJourneyEnabled()) redirect('/onboarding')
  const [{ step }, query] = await Promise.all([params, searchParams])
  if (step !== PROFILE_PREVIEW && !isProfileStep(step)) notFound()
  const user = await requireUser()
  const [business, profile, locale] = await Promise.all([getBusiness(), getProfile(), journeyLocale()])
  const returnTo = parseReturnTo(query.back)
  const pendingName = typeof query.name === 'string' ? query.name.trim().slice(0, 100) : ''

  if (!business) {
    if (step === 'name') return <NameStep links={stepLinks('name', null)} initial={pendingName} hasBusiness={false} />
    if (step === 'category' && pendingName) {
      const links = { ...stepLinks('category', null), backHref: `${stepHref('name')}?name=${encodeURIComponent(pendingName)}` }
      return <CategoryStep links={links} initial={null} pendingName={pendingName} />
    }
    redirect(stepHref('name'))
  }

  const progress = profileProgress({ business, offeringsCount: await countOfferings() })
  if ((step === PROFILE_PREVIEW || !isRequiredProfileStep(step)) && !progress.requiredDone && progress.next) redirect(stepHref(progress.next))

  switch (step) {
    case 'name':
      return <NameStep links={stepLinks('name', returnTo)} initial={business.business_name} hasBusiness />
    case 'category':
      return (
        <CategoryStep
          links={stepLinks('category', returnTo)}
          initial={isBusinessCategory(business.business_category) ? business.business_category : null}
          pendingName={null}
        />
      )
    case 'contact':
      // An owner who signed in with a mobile number finds it already filled in.
      return (
        <ContactStep
          links={stepLinks('contact', returnTo)}
          phone={business.phone ?? localMobileDigits(user.phone) ?? ''}
          whatsapp={business.whatsapp_number ?? ''}
        />
      )
    case 'address':
      return (
        <AddressStep
          links={stepLinks('address', returnTo)}
          initial={{
            state: business.state ?? '',
            district: business.district ?? '',
            taluka: business.taluka ?? '',
            village: business.village ?? '',
            pincode: business.pincode ?? '',
            address_line: business.address_line ?? '',
          }}
        />
      )
    case 'language': {
      // Until the owner answers this, the app's language (their choice on the public pages) is suggested.
      const current = business.content_language
      return <LanguageStep links={stepLinks('language', returnTo)} initial={current && isLanguageCode(current) ? current : locale} />
    }
    case 'photo': {
      const urls = business.logo_asset_id ? await getAssetUrls([business.logo_asset_id]) : {}
      return <PhotoStep links={stepLinks('photo', returnTo)} currentUrl={business.logo_asset_id ? (urls[business.logo_asset_id] ?? null) : null} />
    }
    case 'description':
      return (
        <DescriptionStep
          links={stepLinks('description', returnTo)}
          initial={business.description ?? ''}
          aiAvailable={isAIConfigured()}
          draftScope={business.id}
        />
      )
    case 'offerings':
      return (
        <OfferingsStep
          links={stepLinks('offerings', returnTo)}
          offerings={await listOfferingsWithPhotos()}
          defaultKind={defaultOfferingKind(business.business_category)}
        />
      )
    case 'hours': {
      const saved = weeklyHoursSchema.safeParse(business.opening_hours_weekly)
      return <HoursStep links={stepLinks('hours', returnTo)} initial={saved.success ? saved.data : null} />
    }
    case PROFILE_PREVIEW: {
      const t = getTranslator(locale)
      const [offerings, urls] = await Promise.all([listOfferingsWithPhotos(), business.logo_asset_id ? getAssetUrls([business.logo_asset_id]) : Promise.resolve<Record<string, string>>({})])
      return (
        <div className="flex flex-1 flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl leading-snug font-bold">{t('profile.preview.title')}</h1>
            <p className="text-base text-muted-foreground">{t('profile.preview.help')}</p>
          </div>
          <ProfileSummary
            business={business}
            language={profile?.preferred_language ?? null}
            logoUrl={business.logo_asset_id ? (urls[business.logo_asset_id] ?? null) : null}
            offerings={offerings}
            returnTo="preview"
            t={t}
            intl={intlLocale(locale)}
          />
          <FinishProfile />
        </div>
      )
    }
  }
}
