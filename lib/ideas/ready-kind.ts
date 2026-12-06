/** Home › today's post badge: festival, offer or product (from the owner's own content type and offer). */
export type ReadyPostKind = 'festival' | 'offer' | 'product'

export const readyPostKind = (item: { content_type: string; offer_text: string | null }): ReadyPostKind =>
  item.content_type === 'FESTIVAL' ? 'festival' : item.content_type === 'OFFER' || item.offer_text?.trim() ? 'offer' : 'product'
