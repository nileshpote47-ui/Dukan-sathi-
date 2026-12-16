import { NextResponse } from 'next/server'
import { getBusiness, getCurrentUser, getProfile } from '@/lib/auth/dal'
import { toCsv } from '@/lib/analytics/csv'
import { CROPS_PER_CUSTOMER_MAX } from '@/lib/config/crops'
import { CUSTOMERS_FILE_PATH } from '@/lib/config/customers'
import { customerFileRows, fileColumns, type FileCustomerRow } from '@/lib/customers/customer-file'
import { isFarmShop } from '@/lib/customers/crops'
import { getTranslator, type MessageKey } from '@/lib/i18n'
import { log } from '@/lib/observability/log'
import { allowRequest } from '@/lib/security/rate-limit'
import { createClient } from '@/lib/supabase/server'
import { istDateKey } from '@/lib/utils/datetime'

/*
 * GET /dashboard/customers/file/download (competitor features stage 22): "माझे ग्राहक" as a CSV file for the signed-in
 * owner only (RLS applies and the query filters by owner), made on request and never kept. Column names and values in
 * the owner's language; `?blank=1` gives only the column names, to fill in and add back. Rate-limited; nothing about
 * the customers is logged. Stage 31: farm shops and shops that noted crops get a crops column after the last visit.
 */

const LIMIT = 5000

export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ ok: false }, { status: 401 })
  const [business, profile] = await Promise.all([getBusiness(), getProfile()])
  if (!business?.onboarding_completed_at) return NextResponse.json({ ok: false }, { status: 404 })
  const back = new URL(CUSTOMERS_FILE_PATH, request.url)
  if (!(await allowRequest('customers_export'))) {
    back.searchParams.set('limited', '1')
    return NextResponse.redirect(back, 303)
  }
  const t = getTranslator(profile?.preferred_language)
  const blank = new URL(request.url).searchParams.get('blank') === '1'
  const supabase = await createClient()
  // Stage 31: the customers' crops (the owner's own rows), and whether the file has a crops column at all.
  const crops = await supabase
    .from('customer_crops')
    .select('contact_id, crop, sown_on')
    .eq('owner_id', user.id)
    .limit(LIMIT * CROPS_PER_CUSTOMER_MAX)
  if (crops.error) {
    log.error('[customers] download crops', crops.error.code)
    back.searchParams.set('failed', '1')
    return NextResponse.redirect(back, 303)
  }
  const withCrops = isFarmShop(business.business_category) || (crops.data ?? []).length > 0
  const header = fileColumns(withCrops).map((column) => t(`customers.file.col.${column}` as MessageKey))
  let rows: (string | number | null)[][] = []
  if (!blank) {
    const { data, error } = await supabase
      .from('whatsapp_contacts')
      .select('id, name, phone_e164, customer_group, birthday_day, birthday_month, last_visit_on, opted_out_at, opt_in_source, opt_in_at')
      .eq('owner_id', user.id)
      .order('opted_out_at', { ascending: true, nullsFirst: true })
      .order('name')
      .limit(LIMIT)
    if (error) {
      log.error('[customers] download', error.code)
      back.searchParams.set('failed', '1')
      return NextResponse.redirect(back, 303)
    }
    const byCustomer = new Map<string, { crop: string; sown_on: string }[]>()
    for (const row of crops.data ?? []) byCustomer.set(row.contact_id, [...(byCustomer.get(row.contact_id) ?? []), row])
    const customers: FileCustomerRow[] = (data ?? []).map((row) => ({ ...row, crops: byCustomer.get(row.id) }))
    rows = customerFileRows(
      customers,
      {
        yes: t('customers.file.yes'),
        no: t('customers.file.no'),
        source: (source) => t(`publishing.contacts.source.${source}` as MessageKey),
        day: (iso) => istDateKey(new Date(iso)),
        crop: (kind) => t(`crops.kind.${kind}` as MessageKey),
      },
      withCrops,
    )
  }
  const name = blank ? 'customers-sample.csv' : `customers-${istDateKey(new Date())}.csv`
  return new NextResponse(toCsv(header, rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
