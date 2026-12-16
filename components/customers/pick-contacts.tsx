'use client'

import { Contact, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useState, useSyncExternalStore, useTransition } from 'react'
import { addContactsAction } from '@/app/dashboard/accounts/actions'
import { ActionError } from '@/components/billing/action-error'
import { GroupField } from '@/components/customers/group-field'
import { Button } from '@/components/ui/button'
import { Checkbox, Select } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { SHOW_CUSTOMER_EXTRAS } from '@/lib/config/hidden'
import { CUSTOMER_BATCH_MAX } from '@/lib/config/customers'
import { OWNER_OPT_IN_SOURCES } from '@/lib/config/publishing'
import { canPickContacts, pickedCustomers, type PickedContact, type PickedCustomer } from '@/lib/customers/contacts'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'

const noSubscribe = () => () => {}

type ContactsApi = { select: (props: string[], options: { multiple: boolean }) => Promise<PickedContact[]> }

/**
 * "फोनमधून ग्राहक निवडा" (competitor features stage 3): the phone's own contact list opens (Android Chrome), the owner
 * picks the customers who agreed, checks the list, ticks once that they all agreed and saves. The app never reads
 * the whole phone book: only the contacts the owner picks reach this page. Elsewhere it says to add them one by one.
 */
export function PickContacts({ businessName }: { businessName: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const sourceId = useId()
  // The picker exists only in some browsers; known only on the phone (null while the page is drawn on the server).
  const supported = useSyncExternalStore<boolean | null>(
    noSubscribe,
    () => canPickContacts(navigator),
    () => null,
  )
  const [picked, setPicked] = useState<PickedCustomer[]>([])
  const [notes, setNotes] = useState<{ skipped: number; cut: number }>({ skipped: 0, cut: 0 })
  const [source, setSource] = useState<(typeof OWNER_OPT_IN_SOURCES)[number]>('in_person')
  const [consent, setConsent] = useState(false)
  // Competitor features stage 21: one group for the new customers picked this time ('' = none).
  const [group, setGroup] = useState('')
  const [groupError, setGroupError] = useState<string | undefined>()
  const [error, setError] = useState<MessageKey | null>(null)
  const [pending, startTransition] = useTransition()

  async function pick() {
    setError(null)
    try {
      const contacts = await (navigator as Navigator & { contacts: ContactsApi }).contacts.select(['name', 'tel'], { multiple: true })
      const result = pickedCustomers(contacts)
      const all = [...picked, ...result.customers.filter((c) => !picked.some((p) => p.phone === c.phone))]
      setPicked(all.slice(0, CUSTOMER_BATCH_MAX))
      setNotes({ skipped: result.skipped, cut: Math.max(0, all.length - CUSTOMER_BATCH_MAX) })
    } catch {
      // The owner closed the list without picking: nothing to do.
    }
  }

  function save() {
    if (!consent) return setError('publishing.contacts.consentRequired')
    startTransition(async () => {
      setError(null)
      const result = await addContactsAction({ customers: picked, optInSource: source, consent: true, group })
      setGroupError(result.ok ? undefined : result.fieldErrors?.group)
      if (!result.ok) return setError(result.error)
      const added = result.data?.added ?? 0
      const existing = result.data?.existing ?? 0
      toast.success(existing ? t('customers.pick.savedSome', { n: added, m: existing }) : t('customers.pick.saved', { n: added }))
      setPicked([])
      setConsent(false)
      setGroup('')
      setNotes({ skipped: 0, cut: 0 })
      router.refresh()
    })
  }

  if (supported === null) return null
  if (!supported) return <p className="text-sm text-muted-foreground">{t('customers.pick.unsupported')}</p>

  return (
    <div className="flex flex-col gap-3">
      <Button variant={picked.length ? 'secondary' : 'primary'} size="lg" className="w-full rounded-2xl" onClick={pick}>
        <Contact aria-hidden className="size-5" />
        {picked.length ? t('customers.pick.more') : t('customers.pick.open')}
      </Button>
      {notes.skipped > 0 && <p className="text-sm text-muted-foreground">{t('customers.pick.skipped', { n: notes.skipped })}</p>}
      {notes.cut > 0 && <p className="text-sm text-muted-foreground">{t('customers.pick.tooMany', { n: CUSTOMER_BATCH_MAX })}</p>}

      {picked.length > 0 && (
        <>
          <p className="text-sm font-semibold">{t('customers.pick.count', { n: picked.length })}</p>
          <ul className="flex max-h-72 flex-col divide-y divide-border overflow-y-auto rounded-xl border border-border">
            {picked.map((customer) => (
              <li key={customer.phone} className="flex items-center gap-2 py-1 pr-1 pl-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{customer.name}</span>
                  <span className="block text-sm text-muted-foreground">{customer.phone}</span>
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('customers.pick.remove', { name: customer.name })}
                  onClick={() => setPicked((list) => list.filter((c) => c.phone !== customer.phone))}
                >
                  <X aria-hidden className="size-5" />
                </Button>
              </li>
            ))}
          </ul>
          <label htmlFor={sourceId} className="text-sm font-semibold">
            {t('publishing.contacts.source')}
          </label>
          <Select id={sourceId} value={source} onChange={(e) => setSource(e.target.value as (typeof OWNER_OPT_IN_SOURCES)[number])}>
            {OWNER_OPT_IN_SOURCES.map((value) => (
              <option key={value} value={value}>
                {t(`publishing.contacts.source.${value}` as MessageKey)}
              </option>
            ))}
          </Select>
          {SHOW_CUSTOMER_EXTRAS && <GroupField value={group} onChange={setGroup} error={groupError} help={t('customers.group.pickHelp')} />}
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <Checkbox className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>{t('customers.pick.consent', { business: businessName })}</span>
          </label>
          <ActionError messageKey={error} />
          <Button size="lg" className="w-full rounded-2xl" loading={pending} onClick={save}>
            {t('customers.pick.save', { n: picked.length })}
          </Button>
        </>
      )}
    </div>
  )
}
