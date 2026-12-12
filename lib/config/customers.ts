/*
 * "माझे ग्राहक" and "ग्राहकांना ऑफर पाठवा" (competitor features stage 3, owner's decisions 2026-12-12; Lite and Pro).
 * The customer list is the shop's WhatsApp contacts (whatsapp_contacts): only customers who agreed, with how they
 * agreed. Offers are sent one customer at a time from the owner's own WhatsApp (wa.me links): the app sends nothing
 * itself, uses no WhatsApp API and no credit. Customers who said "नको" are never offered a send button.
 */

export const CUSTOMERS_PATH = '/dashboard/customers'
export const CUSTOMERS_SEND_PATH = '/dashboard/customers/send'
/** Competitor features stage 4: today's birthdays with a ready wish, and the next few days. */
export const BIRTHDAYS_PATH = '/dashboard/customers/birthdays'

/** Customers picked from the phone's contacts are saved this many at a time. */
export const CUSTOMER_BATCH_MAX = 50
/** The offer message (WhatsApp shows long messages fine, but a short offer is read). */
export const OFFER_MESSAGE_MAX = 1000
/** The list shows at most this many customers (the data layer reads this many). */
export const CUSTOMER_LIST_MAX = 500

/*
 * Customers' birthdays (competitor features stage 4, owner's decisions 2026-12-12): a day and a month only (no year);
 * on the day, Home shows a card and the birthdays page offers a ready wish (an owner-approved line, no offer, no stop
 * line: it is a wish, not an offer) to send from the owner's own WhatsApp, and one wish picture for everyone (no
 * customer name on it). Customers who said "नको" get no reminder and no send button.
 */

/** The birthdays page also lists the next this-many days (today not included). */
export const BIRTHDAY_UPCOMING_DAYS = 7
