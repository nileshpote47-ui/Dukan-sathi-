import { ArrowLeft, Download, FileSpreadsheet, FileUp, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionError } from '@/components/billing/action-error'
import { CustomerFileImport } from '@/components/customers/customer-file-import'
import { buttonVariants } from '@/components/ui/button'
import { requireOnboardedBusiness } from '@/lib/auth/dal'
import { CROPS_PER_CUSTOMER_MAX } from '@/lib/config/crops'
import { CUSTOMERS_FILE_DOWNLOAD_PATH, CUSTOMERS_PATH } from '@/lib/config/customers'
import { cropNamesForFile } from '@/lib/customers/crop-names'
import { isFarmShop } from '@/lib/customers/crops'
import { listCustomerCrops } from '@/lib/data/crops'
import { listWhatsAppContacts } from '@/lib/data/publishing'
import { getTranslator } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

export const metadata: Metadata = { title: 'Customer file' }

/**
 * "Excel / CSV फाईल" (competitor features stage 22, owner's choice "ग्राहक यादी CSV", 2026-12-15; Lite and Pro, every
 * plan): "माझे ग्राहक" downloads as a CSV file made on request (never kept), and customers who agreed can be added from
 * a CSV file the owner picks — read only on the phone, checked, then saved with one consent tick. No AI, no credits.
 * Stage 31: farm shops and shops that noted crops also get the customers' crops in the file (and new customers bring
 * theirs).
 */
export default async function CustomerFilePage({ searchParams }: PageProps<'/dashboard/customers/file'>) {
  const [{ business, profile }, contacts, crops, params] = await Promise.all([
    requireOnboardedBusiness(),
    listWhatsAppContacts(),
    listCustomerCrops(),
    searchParams,
  ])
  const t = getTranslator(profile?.preferred_language)
  const showCrops = isFarmShop(business.business_category) || crops.length > 0
  const groups = [...new Set(contacts.map((c) => c.customer_group).filter((g): g is string => Boolean(g)))]

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={CUSTOMERS_PATH} className="inline-flex min-h-11 min-w-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          {t('customers.title')}
        </Link>
        <h1 className="font-display text-2xl leading-tight font-bold">{t('customers.file.title')}</h1>
        <p className="text-muted-foreground">{t('customers.file.help')}</p>
      </header>

      <section aria-labelledby="download-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="download-title" className="flex items-center gap-2 font-display text-lg font-bold">
          <Download aria-hidden className="size-5 shrink-0 text-primary" />
          {t('customers.file.download.title')}
        </h2>
        {params.limited === '1' && <ActionError messageKey="errors.rateLimited" />}
        {params.failed === '1' && <ActionError messageKey="errors.generic" />}
        {contacts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('customers.file.download.empty')}</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{t('customers.file.download.help', { n: contacts.length })}</p>
            {/* A plain link: the file downloads and the page stays. */}
            <a href={CUSTOMERS_FILE_DOWNLOAD_PATH} className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'w-full rounded-2xl')}>
              <FileSpreadsheet aria-hidden className="size-5" />
              {t('customers.file.download.button')}
            </a>
            <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              {t('customers.file.download.private')}
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="add-title" className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <h2 id="add-title" className="flex items-center gap-2 font-display text-lg font-bold">
          <FileUp aria-hidden className="size-5 shrink-0 text-primary" />
          {t('customers.file.add.title')}
        </h2>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-muted-foreground">
          <li>{t('customers.file.add.step1')}</li>
          <li>{t('customers.file.add.step2')}</li>
          <li>{t('customers.file.add.step3')}</li>
        </ol>
        {showCrops && <p className="text-sm text-muted-foreground">{t('customers.file.add.crops', { max: CROPS_PER_CUSTOMER_MAX })}</p>}
        <a
          href={`${CUSTOMERS_FILE_DOWNLOAD_PATH}?blank=1`}
          className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline"
        >
          <Download aria-hidden className="size-4" />
          {t('customers.file.add.sample')}
        </a>
        <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          {t('customers.file.add.onlyAgreed')}
        </p>
        <CustomerFileImport
          businessName={business.business_name}
          existingPhones={contacts.map((c) => c.phone_e164)}
          existingGroups={groups}
          cropNames={cropNamesForFile()}
        />
      </section>
    </div>
  )
}
