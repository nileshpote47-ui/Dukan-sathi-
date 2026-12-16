'use client'

import { Cake, CalendarCheck, FileUp, Sprout, Tag, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useState, useTransition } from 'react'
import { importContactsAction } from '@/app/dashboard/accounts/actions'
import { ActionError } from '@/components/billing/action-error'
import { Button, buttonVariants } from '@/components/ui/button'
import { Checkbox, Select } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { CROPS_PER_CUSTOMER_MAX, type CropKind } from '@/lib/config/crops'
import { CUSTOMER_BATCH_MAX, CUSTOMER_FILE_MAX_KB, CUSTOMER_GROUP_MAX, CUSTOMER_GROUPS_MAX, CUSTOMER_LIST_MAX } from '@/lib/config/customers'
import { OWNER_OPT_IN_SOURCES } from '@/lib/config/publishing'
import { formatBirthday } from '@/lib/customers/birthdays'
import { filePhone, looksLikeSpreadsheetFile, readCustomerFile, type FileCustomer, type FileNotes } from '@/lib/customers/customer-file'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'
import { formatDayKeyWithYear, intlLocale } from '@/lib/utils/datetime'

type FileProblem = { key: MessageKey; values?: Record<string, string | number> }

/** The first few row numbers, then "…" (the owner finds them in the spreadsheet). */
const rowList = (rows: readonly number[]) => rows.slice(0, 8).join(', ') + (rows.length > 8 ? ', …' : '')

/**
 * "फाईलमधून ग्राहक जोडा" (competitor features stage 22): the owner picks a CSV file (from Excel or Google Sheets, or the
 * list downloaded earlier). It is read only on this phone; the owner checks the customers found (and can take any
 * out), says how they agreed, ticks once and saves. They go to the server CUSTOMER_BATCH_MAX at a time; customers
 * already in the list and customers marked "no" are never added. Stage 31: new customers bring their crops from the
 * file (crop words from the server, `cropNames`).
 */
export function CustomerFileImport({
  businessName,
  existingPhones,
  existingGroups,
  cropNames,
}: {
  businessName: string
  existingPhones: string[]
  existingGroups: string[]
  /** Stage 31: the app's crop words in every language, tidied (`cropNamesForFile()`). */
  cropNames: Record<string, CropKind>
}) {
  const { t, locale } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const fileId = useId()
  const sourceId = useId()
  const [customers, setCustomers] = useState<FileCustomer[]>([])
  const [notes, setNotes] = useState<FileNotes | null>(null)
  const [problem, setProblem] = useState<FileProblem | null>(null)
  const [source, setSource] = useState<(typeof OWNER_OPT_IN_SOURCES)[number]>('in_person')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [pending, startTransition] = useTransition()
  const room = Math.max(0, CUSTOMER_LIST_MAX - existingPhones.length)

  function reset() {
    setCustomers([])
    setNotes(null)
    setProblem(null)
    setConsent(false)
    setError(null)
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // The same file can be picked again after it is fixed.
    event.target.value = ''
    if (!file) return
    reset()
    if (file.size > CUSTOMER_FILE_MAX_KB * 1024) return setProblem({ key: 'customers.file.error.tooBig', values: { max: CUSTOMER_FILE_MAX_KB } })
    let text: string
    try {
      text = await file.text()
    } catch {
      return setProblem({ key: 'customers.file.error.unreadable' })
    }
    if (looksLikeSpreadsheetFile(file.name, text)) return setProblem({ key: 'customers.file.error.spreadsheet' })
    const read = readCustomerFile(text, { existingPhones, existingGroups, room, cropNames })
    setNotes(read.notes)
    if (read.newGroups.length > 0 && existingGroups.length + read.newGroups.length > CUSTOMER_GROUPS_MAX)
      return setProblem({
        key: 'customers.file.error.groups',
        values: { n: read.newGroups.length, max: CUSTOMER_GROUPS_MAX, have: existingGroups.length },
      })
    if (read.customers.length === 0) return setProblem({ key: room === 0 && read.notes.cut > 0 ? 'customers.file.full' : 'customers.file.error.none' })
    setCustomers(read.customers)
  }

  function save() {
    if (!consent) return setError('publishing.contacts.consentRequired')
    startTransition(async () => {
      setError(null)
      const list = customers
      let added = 0
      let existing = 0
      let crops = 0
      let cropsFailed = false
      for (let start = 0; start < list.length; start += CUSTOMER_BATCH_MAX) {
        setProgress({ done: start, total: list.length })
        const batch = list.slice(start, start + CUSTOMER_BATCH_MAX)
        const result = await importContactsAction({
          customers: batch.map(({ name, phone, group, birthdayMonth, birthdayDay, lastVisit, crops }) => ({
            name,
            phone,
            group,
            birthdayMonth,
            birthdayDay,
            lastVisit,
            crops,
          })),
          optInSource: source,
          consent: true,
        })
        if (!result.ok) {
          // What was saved stays saved; the rest stays here to try again.
          setProgress(null)
          setCustomers(list.slice(start))
          setError(result.error)
          if (start > 0) toast.success(t('customers.file.partly', { done: start, left: list.length - start }))
          router.refresh()
          return
        }
        added += result.data?.added ?? 0
        existing += result.data?.existing ?? 0
        crops += result.data?.crops ?? 0
        cropsFailed ||= result.data?.cropsFailed ?? false
      }
      setProgress(null)
      const saved = existing ? t('customers.file.savedSome', { n: added, m: existing }) : t('customers.file.saved', { n: added })
      toast.success(crops > 0 ? `${saved} ${t('customers.file.cropsSaved', { n: crops })}` : saved)
      if (cropsFailed) toast.error(t('customers.file.cropsFailed'))
      reset()
      router.refresh()
    })
  }

  const noteLines: string[] = notes
    ? [
        notes.badPhone.length > 0 ? t('customers.file.note.badPhone', { n: notes.badPhone.length, rows: rowList(notes.badPhone) }) : '',
        notes.repeated > 0 ? t('customers.file.note.repeated', { n: notes.repeated }) : '',
        notes.inList > 0 ? t('customers.file.note.inList', { n: notes.inList }) : '',
        notes.saidNo > 0 ? t('customers.file.note.saidNo', { n: notes.saidNo }) : '',
        notes.longGroup > 0 ? t('customers.file.note.longGroup', { n: notes.longGroup, max: CUSTOMER_GROUP_MAX }) : '',
        notes.badBirthday > 0 ? t('customers.file.note.badBirthday', { n: notes.badBirthday }) : '',
        notes.badVisit > 0 ? t('customers.file.note.badVisit', { n: notes.badVisit }) : '',
        notes.badCrop > 0 ? t('customers.file.note.badCrop', { n: notes.badCrop, max: CROPS_PER_CUSTOMER_MAX }) : '',
        notes.cut > 0 ? t('customers.file.note.cut', { n: notes.cut, max: CUSTOMER_LIST_MAX }) : '',
      ].filter(Boolean)
    : []

  return (
    <div className="flex flex-col gap-3">
      <input
        id={fileId}
        type="file"
        accept=".csv,text/csv,text/comma-separated-values,text/plain,.txt"
        className="peer sr-only"
        disabled={pending}
        onChange={onFile}
      />
      <label
        htmlFor={fileId}
        className={cn(
          buttonVariants({ variant: customers.length ? 'secondary' : 'primary', size: 'lg' }),
          'w-full cursor-pointer rounded-2xl peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
          pending && 'pointer-events-none opacity-60',
        )}
      >
        <FileUp aria-hidden className="size-5" />
        {customers.length || notes ? t('customers.file.add.chooseAgain') : t('customers.file.add.choose')}
      </label>

      {problem && (
        <p role="alert" className="rounded-xl bg-destructive-soft p-3 text-sm font-medium text-destructive">
          {t(problem.key, problem.values)}
        </p>
      )}
      {noteLines.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground" aria-label={t('customers.file.notes')}>
          {noteLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      {customers.length > 0 && (
        <>
          <p className="text-sm font-semibold">{t('customers.file.found', { n: customers.length })}</p>
          <ul
            className="flex max-h-80 flex-col divide-y divide-border overflow-y-auto rounded-xl border border-border"
            aria-label={t('customers.file.found', { n: customers.length })}
          >
            {customers.map((customer) => (
              <li key={customer.phone} className="flex items-center gap-2 py-1 pr-1 pl-3" aria-label={customer.name}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{customer.name}</span>
                  <span className="block text-sm text-muted-foreground">{filePhone(customer.phone)}</span>
                  {(customer.group || customer.birthdayDay || customer.lastVisit || customer.crops) && (
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
                      {customer.group && (
                        <span className="inline-flex min-w-0 items-center gap-1 text-primary">
                          <Tag aria-hidden className="size-3.5 shrink-0" />
                          <span className="truncate">{t('customers.group.badge', { name: customer.group })}</span>
                        </span>
                      )}
                      {customer.birthdayDay && customer.birthdayMonth && (
                        <span className="inline-flex items-center gap-1">
                          <Cake aria-hidden className="size-3.5 shrink-0 text-primary" />
                          {formatBirthday({ month: Number(customer.birthdayMonth), day: Number(customer.birthdayDay) }, intlLocale(locale))}
                        </span>
                      )}
                      {customer.lastVisit && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarCheck aria-hidden className="size-3.5 shrink-0 text-primary" />
                          {t('customers.visit.on', { date: formatDayKeyWithYear(customer.lastVisit, intlLocale(locale)) })}
                        </span>
                      )}
                      {customer.crops?.map((crop) => (
                        <span key={`${crop.crop} ${crop.sownOn}`} className="inline-flex items-center gap-1" data-testid="file-crop">
                          <Sprout aria-hidden className="size-3.5 shrink-0 text-primary" />
                          {t(`crops.kind.${crop.crop}` as MessageKey)} · {formatDayKeyWithYear(crop.sownOn, intlLocale(locale))}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  aria-label={t('customers.pick.remove', { name: customer.name })}
                  onClick={() => setCustomers((list) => list.filter((c) => c.phone !== customer.phone))}
                >
                  <X aria-hidden className="size-5" />
                </Button>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">{t('customers.file.existingNote')}</p>
          <label htmlFor={sourceId} className="text-sm font-semibold">
            {t('publishing.contacts.source')}
          </label>
          <Select id={sourceId} value={source} disabled={pending} onChange={(e) => setSource(e.target.value as (typeof OWNER_OPT_IN_SOURCES)[number])}>
            {OWNER_OPT_IN_SOURCES.map((value) => (
              <option key={value} value={value}>
                {t(`publishing.contacts.source.${value}` as MessageKey)}
              </option>
            ))}
          </Select>
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <Checkbox className="mt-0.5" checked={consent} disabled={pending} onChange={(e) => setConsent(e.target.checked)} />
            <span>{t('customers.pick.consent', { business: businessName })}</span>
          </label>
          <ActionError messageKey={error} />
          {progress && (
            <p role="status" className="text-sm font-medium">
              {t('customers.file.saving', { done: progress.done, n: progress.total })}
            </p>
          )}
          <Button size="lg" className="w-full rounded-2xl" loading={pending} onClick={save}>
            {t('customers.file.save', { n: customers.length })}
          </Button>
        </>
      )}
    </div>
  )
}
