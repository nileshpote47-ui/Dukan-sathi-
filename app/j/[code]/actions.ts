'use server'

import type { JoinOutcome } from '@/lib/config/join'
import { joinShop } from '@/lib/services/join'
import { joinShopSchema } from '@/lib/validation/join'

/*
 * The customer's yes on the shop's join page (competitor features stage 33; public, no session). Validated on the
 * server; the shop comes only from the page's code, never from anything else in the form.
 */

export interface JoinState {
  outcome: JoinOutcome | null
}

export async function joinShopAction(_previous: JoinState, formData: FormData): Promise<JoinState> {
  const parsed = joinShopSchema.safeParse({
    code: formData.get('code') ?? '',
    phone: formData.get('phone') ?? '',
    name: formData.get('name') ?? '',
    website: formData.get('website') ?? '',
  })
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message
    return { outcome: message === 'bad_name' ? 'bad_name' : message === 'invalid' ? 'invalid' : 'bad_phone' }
  }
  // A filled hidden field is a script: it is told "joined" and nothing is saved.
  if (parsed.data.website?.trim()) return { outcome: 'joined' }
  return { outcome: await joinShop(parsed.data) }
}
