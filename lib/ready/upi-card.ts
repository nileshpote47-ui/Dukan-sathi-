import type { Translate } from '@/lib/i18n'
import type { LanguageCode } from '@/lib/config/languages'
import { footerLine } from '@/lib/ready/facts'
import type { PreparedBusiness } from '@/lib/setup/prepared'

/** What the counter UPI picture shows, in the shop's post language (competitor features stage 3). Pure. */
export function buildUpiCard(
  business: Pick<PreparedBusiness, 'business_name' | 'phone' | 'village' | 'taluka' | 'district'>,
  upiId: string,
  t: Translate,
  language: LanguageCode,
) {
  return {
    upiId,
    shopName: business.business_name,
    title: t('ready.upi.picture.title'),
    appsLine: t('ready.upi.picture.apps'),
    footerLine: footerLine(business, t, language),
  }
}
