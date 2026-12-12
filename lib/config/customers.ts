/*
 * "माझे ग्राहक" and "ग्राहकांना ऑफर पाठवा" (competitor features stage 3, owner's decisions 2026-12-12; Lite and Pro).
 * The customer list is the shop's WhatsApp contacts (whatsapp_contacts): only customers who agreed, with how they
 * agreed. Offers are sent one customer at a time from the owner's own WhatsApp (wa.me links): the app sends nothing
 * itself, uses no WhatsApp API and no credit. Customers who said "नको" are never offered a send button.
 */

export const CUSTOMERS_PATH = '/dashboard/customers'
export const CUSTOMERS_SEND_PATH = '/dashboard/customers/send'

/** Customers picked from the phone's contacts are saved this many at a time. */
export const CUSTOMER_BATCH_MAX = 50
/** The offer message (WhatsApp shows long messages fine, but a short offer is read). */
export const OFFER_MESSAGE_MAX = 1000
/** The list shows at most this many customers (the data layer reads this many). */
export const CUSTOMER_LIST_MAX = 500
