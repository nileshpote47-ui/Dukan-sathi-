import type { OfferingKind } from '@/lib/config/offerings'
import { ITEM_LIST_MESSAGE_MAX } from '@/lib/config/ready'

/*
 * "WhatsApp वस्तूंची यादी" (competitor features stage 20, owner's choice 2026-12-15). Pure: a numbered WhatsApp
 * message of the shop's own products and services, so a customer can answer with just a number ("2 - 3"). Built ONLY
 * from what the shop saved (names, the owner's own price words, phone/town, open website) and the approved words the
 * page passes in: nothing invented, no AI, no credit. The app sends nothing itself: the owner shares or copies it, or
 * sends it to customers one at a time from their own WhatsApp (with the stop line).
 */

export interface ListItem {
  id: string
  name: string
  kind: OfferingKind
  /** The owner's own price words, or '' when there is none. */
  price: string
}

export interface ItemListWords {
  shop: string
  /** "आजचे भाव (15 डिसेंबर)" / "दरपत्रक" / "सेवा आणि दर", already in the shop's post language. */
  heading: string
  /** Section headings, used only when the list has both products and services. */
  products: string
  services: string
  /** "Send the number and how much you want" (empty = left out). */
  orderLine: string
  /** "Our website: <url>" (empty = no open website). */
  websiteLine: string
  /** The phone, else the village/town (empty = left out). */
  footerLine: string
}

export interface ItemList {
  text: string
  /** How many items are in the message. */
  shown: number
  /** Ticked items left out because the message would be too long for WhatsApp to open from a link. */
  left: number
}

const tidy = (value: string) => value.replace(/\s+/g, ' ').trim()
/** WhatsApp's bold, italic and strike marks would break the *bold* shop name and headings. */
const plain = (value: string) => tidy(value.replace(/[*_~`]/g, ''))

/** One numbered line: "3. Basmati rice — ₹80/kg", or just the name when there is no price. */
export function itemLine(number: number, item: Pick<ListItem, 'name' | 'price'>): string {
  const name = tidy(item.name)
  const price = tidy(item.price)
  return price ? `${number}. ${name} — ${price}` : `${number}. ${name}`
}

/** Ticked at first: every product and service (the owner unticks what is not for sale today). */
export function defaultListSelection(items: readonly ListItem[]): string[] {
  return items.filter((i) => tidy(i.name)).map((i) => i.id)
}

/**
 * The message. Products first, then services (in the owner's order inside each), numbered 1, 2, 3… across both so a
 * reply number is never ambiguous. Items are added while the whole message stays within `ITEM_LIST_MESSAGE_MAX`;
 * the rest are counted in `left` (the page says so). Empty text when nothing is ticked.
 */
export function buildItemList(items: readonly ListItem[], selected: readonly string[], words: ItemListWords, max = ITEM_LIST_MESSAGE_MAX): ItemList {
  const ticked = new Set(selected)
  const chosen = items.filter((i) => ticked.has(i.id) && tidy(i.name))
  if (chosen.length === 0) return { text: '', shown: 0, left: 0 }

  const products = chosen.filter((i) => i.kind !== 'SERVICE')
  const services = chosen.filter((i) => i.kind === 'SERVICE')
  const both = products.length > 0 && services.length > 0

  const head = [`*${plain(words.shop)}*`, plain(words.heading)].filter(Boolean).join('\n')
  const tail = [tidy(words.orderLine), tidy(words.websiteLine), tidy(words.footerLine)].filter(Boolean).join('\n')
  const join = (body: string[]) => [head, body.join('\n'), tail].filter(Boolean).join('\n\n')

  const body: string[] = []
  let number = 0
  let left = 0
  for (const [group, label] of [
    [products, words.products],
    [services, words.services],
  ] as const) {
    let headed = false
    for (const item of group) {
      const lines = []
      if (both && !headed) lines.push(...(body.length ? ['', `*${plain(label)}*`] : [`*${plain(label)}*`]))
      lines.push(itemLine(number + 1, item))
      if (left > 0 || join([...body, ...lines]).length > max) {
        left += 1
        continue
      }
      body.push(...lines)
      headed = true
      number += 1
    }
  }
  return { text: number > 0 ? join(body) : '', shown: number, left: number > 0 ? left : chosen.length }
}

/** What one customer gets from "माझे ग्राहक": the list, then the stop line (always; stage 3 rule). */
export function customerListText(list: string, optOutLine: string): string {
  return list.trim() ? `${list.trim()}\n\n${optOutLine.trim()}` : ''
}
