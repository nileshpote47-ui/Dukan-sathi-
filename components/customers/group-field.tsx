'use client'

import { createContext, type ReactNode, useContext, useId } from 'react'
import { Chip } from '@/components/ui/chip'
import { Input } from '@/components/ui/input'
import { CUSTOMER_GROUP_MAX, CUSTOMER_GROUP_SUGGESTIONS } from '@/lib/config/customers'
import { cleanGroupName, sameGroup } from '@/lib/customers/groups'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { decodeMessage } from '@/lib/validation/messages'

/*
 * Customer groups (competitor features stage 21): the shop's group names, given once for the whole "माझे ग्राहक" page
 * (a list can hold 500 customers, each with its own change form) instead of to every form.
 */
const GroupsContext = createContext<readonly string[]>([])

export function CustomerGroupsProvider({ groups, children }: { groups: readonly string[]; children: ReactNode }) {
  return <GroupsContext.Provider value={groups}>{children}</GroupsContext.Provider>
}

/**
 * "गट": one tap on a group the shop already has, a ready suggestion ("नेहमीचे ग्राहक", "घाऊक", "शेतकरी") or "गट नाही",
 * or a new name typed in the box. The server tidies the name and joins a group the shop already has.
 */
export function GroupField({ value, onChange, error, help }: { value: string; onChange: (value: string) => void; error?: string; help?: string }) {
  const { t } = useI18n()
  const groups = useContext(GroupsContext)
  const id = useId()
  const current = cleanGroupName(value)
  const suggestions = CUSTOMER_GROUP_SUGGESTIONS.map((key) => t(`customers.group.suggest.${key}` as MessageKey)).filter(
    (word) => !groups.some((group) => sameGroup(group, word)),
  )
  const decoded = error ? decodeMessage(error) : null

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold">
        {t('customers.group.label')} <span className="font-normal text-muted-foreground">({t('common.optional')})</span>
      </legend>
      <p className="text-sm text-muted-foreground">{help ?? t('customers.group.help')}</p>
      <div className="flex flex-wrap gap-2">
        <Chip selected={!current} onClick={() => onChange('')}>
          {t('customers.group.none')}
        </Chip>
        {[...groups, ...suggestions].map((name) => (
          <Chip key={name} selected={sameGroup(current, name)} onClick={() => onChange(name)}>
            {name}
          </Chip>
        ))}
      </div>
      <label htmlFor={`${id}-name`} className="text-sm">
        {t('customers.group.newLabel')}
      </label>
      <Input
        id={`${id}-name`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={CUSTOMER_GROUP_MAX}
        autoComplete="off"
        aria-invalid={decoded ? true : undefined}
        aria-describedby={decoded ? `${id}-error` : undefined}
      />
      {decoded && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {t(decoded.key, decoded.values)}
        </p>
      )}
    </fieldset>
  )
}
