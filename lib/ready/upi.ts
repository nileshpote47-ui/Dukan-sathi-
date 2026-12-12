/*
 * "UPI पेमेंट QR" for the counter (competitor features stage 3, owner's decision 2026-12-12: the UPI ID is saved in
 * the profile). Pure. The QR is a plain UPI payment link with the shop's own UPI ID and no amount: the customer's
 * UPI app asks the amount. The app never takes, holds or checks any payment; the owner checks the ID by receiving
 * ₹1 from another phone before putting the QR on the counter.
 */

/** Same rule as the database check (businesses_upi_id_format): lower case, name@bank. */
export const UPI_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{1,63}@[a-z][a-z0-9]{1,31}$/

/** What the owner typed, tidied (spaces removed, lower case), or null when it is not a UPI ID. */
export function normalizeUpiId(raw: string): string | null {
  const value = raw.replace(/\s+/g, '').toLowerCase()
  return value.length <= 100 && UPI_ID_PATTERN.test(value) ? value : null
}

/** The shop's name in plain Latin letters for the payee name (some UPI apps refuse other letters); '' when none. */
export function payeeName(shopName: string): string {
  return shopName
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50)
}

/** The QR's content: upi://pay with the UPI ID, the payee name when there is one in Latin letters, rupees. */
export function upiPayLink(upiId: string, shopName: string): string {
  const name = payeeName(shopName)
  return `upi://pay?pa=${upiId}${name ? `&pn=${encodeURIComponent(name)}` : ''}&cu=INR`
}
