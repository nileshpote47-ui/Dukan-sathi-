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

/*
 * Festival offer (competitor features stage 5, owner's request 2026-12-13): from this many days before a festival in
 * lib/config/festivals.ts (shop groups respected) until the festival day, Home shows "सणाची ऑफर". One page then gives
 * the festival wish picture with the owner's own offer line (post and full-screen status sizes) and the offer message
 * for customers, sent one at a time from the owner's own WhatsApp with the stop line always added. Nothing is stored,
 * sent or written by AI; no credit is used.
 */
export const FESTIVAL_OFFER_PATH = '/dashboard/customers/festival'
export const FESTIVAL_OFFER_DAYS_BEFORE = 7
/** The owner's offer line: short enough to read on the picture. */
export const FESTIVAL_OFFER_LINE_MAX = 120

/*
 * Customer groups (competitor features stage 21, owner's choice "ग्राहकांचे गट", 2026-12-15): each customer can be in
 * one group of the owner's own words (whatsapp_contacts.customer_group), and every "send to my customers" list can
 * show one group at a time. Mirrors the database: the column's check (1–30 characters, tidy spaces) and the
 * whatsapp_contacts_group_limit() check, run once per statement by its two triggers (20 groups per shop).
 */
export const CUSTOMER_GROUP_MAX = 30
export const CUSTOMER_GROUPS_MAX = 20
/** Ready group names offered as chips until the shop uses them (words `customers.group.suggest.*`). */
export const CUSTOMER_GROUP_SUGGESTIONS = ['regular', 'wholesale', 'farmers'] as const
export type CustomerGroupSuggestion = (typeof CUSTOMER_GROUP_SUGGESTIONS)[number]

/*
 * Customer list file (competitor features stage 22, owner's choice "ग्राहक यादी CSV", 2026-12-15; Lite and Pro):
 * "माझे ग्राहक" downloads as a CSV file (Excel, Google Sheets) made on request and never kept, and customers who
 * agreed can be added from a CSV file. The file is read only on the owner's phone; only the customers the owner
 * confirms (with one consent tick and how they agreed) go to the server, CUSTOMER_BATCH_MAX at a time. Customers
 * already in the list are never changed, and a customer who said "नको" is never added as agreeing.
 */
export const CUSTOMERS_FILE_PATH = '/dashboard/customers/file'
/** The download (route handler); `?blank=1` gives only the column names, to fill in. */
export const CUSTOMERS_FILE_DOWNLOAD_PATH = '/dashboard/customers/file/download'
/** A file larger than this is refused before it is read (500 customers fit in far less). */
export const CUSTOMER_FILE_MAX_KB = 200

/*
 * A customer's last visit (competitor features stage 28, owner's choice "ग्राहकाची शेवटची भेट", 2026-12-16; report
 * feature 16; Lite and Pro): the India-time day the customer last came to the shop, noted by the owner ("आज आले" or
 * a date), only whatsapp_contacts.last_visit_on (a date, nothing else about the visit). Customers whose last noted
 * visit is CUSTOMER_AWAY_DAYS or more days ago can be shown together and sent an offer one at a time, like a group;
 * customers without a noted visit are never counted as away. LAST_VISIT_EARLIEST mirrors the database check
 * (whatsapp_contacts_last_visit_on); the database also refuses a day after today, India time.
 */
export const CUSTOMER_AWAY_DAYS = 30
export const LAST_VISIT_EARLIEST = '2020-01-01'

/*
 * "परत या" message (competitor features stage 30, owner's choice 2026-12-16; report feature 19; Lite and Pro): the
 * customers who still want messages and have not come for CUSTOMER_AWAY_DAYS days or more (stage 28's noted last
 * visit) get a ready "we miss you, do come" message with their name, the owner's own optional line word for word and
 * the shop's name, sent one at a time from the owner's own WhatsApp with the stop line always added. The number of
 * days and the date are never put in the message. Nothing is stored on the server; no AI, no credits.
 */
export const COMEBACK_PATH = '/dashboard/customers/comeback'
/** The owner's optional line (an offer, new stock): one short line, like the festival offer line. */
export const COMEBACK_LINE_MAX = 120
