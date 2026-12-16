import { ArrowLeft, ClipboardList, Info, MessageCircle, Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { CropStepForm, CropStepRow } from '@/components/customers/crop-forms'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CROP_KINDS, CROPS_PATH, type CropKind } from '@/lib/config/crops'
import { cropReminderMessage } from '@/lib/customers/crops'
import { offerText } from '@/lib/customers/offer'
import { listCropSteps } from '@/lib/data/crops'
import { pictureLanguage } from '@/lib/data/ready'
import { getTranslator } from '@/lib/i18n'

export const metadata: Metadata = { title: 'Crop reminder plan' }

/**
 * "माझा पीक reminder आराखडा" (competitor features stage 29): the shop's own plan — per crop, after how many days from
 * sowing which line of the owner's goes to the farmer (at most CROP_STEPS_PER_CROP_MAX per crop). The app ships no
 * farming advice: the plan starts empty and every line is the owner's own words. The preview shows the frame the
 * farmer gets (approved words) around the owner's first line.
 */
export default async function CropPlanPage() {
  const [{ business, profile }, steps] = await Promise.all([requireOnboardedBusiness(), listCropSteps()])
  const t = getTranslator(profile?.preferred_language)
  const pt = getTranslator(pictureLanguage(business, profile))
  const cropName = (crop: CropKind) => t(`crops.kind.${crop}`)
  const groups = CROP_KINDS.map((crop) => ({ crop, steps: steps.filter((s) => s.crop === crop) })).filter((g) => g.steps.length > 0)
  const first = groups[0]?.steps[0]
  const preview = first
    ? offerText(
        cropReminderMessage(pt, { name: pt('crops.plan.previewName'), crop: first.crop, days: first.dayAfter, line: first.message, shop: business.business_name }),
        pt('customers.send.optOutLine'),
      )
    : null

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={CROPS_PATH} className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t('crops.title')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('crops.plan.title')}</h1>
        <p className="text-muted-foreground">{t('crops.plan.help')}</p>
        <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>{t('crops.noAdvice')}</span>
        </p>
      </header>

      <section aria-labelledby="plan-add" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="plan-add" className="flex items-center gap-2 font-display text-lg font-bold">
          <Plus aria-hidden className="size-5 shrink-0 text-primary" />
          {t('crops.plan.add')}
        </h2>
        <CropStepForm crops={CROP_KINDS.map((value) => ({ value, label: cropName(value) }))} />
      </section>

      {preview && (
        <section aria-labelledby="plan-preview" className="flex flex-col gap-2">
          <h2 id="plan-preview" className="flex items-center gap-2 font-display text-lg font-bold">
            <MessageCircle aria-hidden className="size-5 shrink-0 text-primary" />
            {t('crops.plan.preview')}
          </h2>
          <p className="rounded-2xl bg-[#e7fbe0] p-3 text-sm whitespace-pre-line text-[#17201c]" data-testid="crop-plan-preview">
            {preview}
          </p>
        </section>
      )}

      {groups.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          <ClipboardList aria-hidden className="size-5 shrink-0" />
          {t('crops.plan.empty')}
        </p>
      ) : (
        groups.map((group) => (
          <section key={group.crop} aria-labelledby={`plan-${group.crop}`} className="flex flex-col gap-1">
            <h2 id={`plan-${group.crop}`} className="font-display text-lg font-bold">
              {cropName(group.crop)} ({group.steps.length})
            </h2>
            <ul className="flex flex-col divide-y divide-border rounded-3xl border border-border bg-card px-4">
              {group.steps.map((step) => (
                <CropStepRow key={`${step.id}:${step.dayAfter}:${step.message}`} id={step.id} dayAfter={step.dayAfter} message={step.message} cropLabel={cropName(group.crop)} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
