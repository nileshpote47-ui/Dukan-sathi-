import { Check, Minus } from 'lucide-react'
import Link from 'next/link'
import { DataTable, Pager, pageParam } from '@/components/admin/ui'
import { getProfile } from '@/lib/auth/dal'
import { ADMIN_PAGE_SIZE, adminAutomaticSetups } from '@/lib/data/admin'
import { getTranslator } from '@/lib/i18n'
import { formatDate, intlLocale } from '@/lib/utils/datetime'

function Mark({ on, yes, no }: { on: boolean; yes: string; no: string }) {
  return on ? (
    <span className="inline-flex items-center gap-1 text-success">
      <Check aria-hidden className="size-4" />
      <span className="sr-only">{yes}</span>
    </span>
  ) : (
    <span className="inline-flex items-center text-muted-foreground">
      <Minus aria-hidden className="size-4" />
      <span className="sr-only">{no}</span>
    </span>
  )
}

/**
 * Automatic setups (Phase 10, Stage E; master prompt 8): shops that paid the Automatic setup fee and how far each step is, so
 * the team knows whom to help. Read-only; the database function re-checks admin access and writes an audit record.
 */
export default async function AdminAutomaticPage({ searchParams }: PageProps<'/admin/automatic'>) {
  const raw = await searchParams
  const profile = await getProfile()
  const t = getTranslator(profile?.preferred_language)
  const locale = intlLocale(profile?.preferred_language)
  const page = pageParam(raw.page)
  const data = await adminAutomaticSetups({ page })
  const yes = t('admin.yes')
  const no = t('admin.no')
  const date = (iso: string | null) => (iso ? formatDate(iso, locale) : '—')

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">{t('admin.nav.automatic')}</h1>
      <p className="mb-4 text-sm text-muted-foreground">{t('admin.automatic.note')}</p>
      <DataTable
        caption={t('admin.nav.automatic')}
        headers={[
          t('admin.col.business'),
          t('admin.automatic.phone'),
          t('admin.automatic.paid'),
          t('admin.automatic.website'),
          t('admin.automatic.google'),
          t('admin.automatic.social'),
          t('admin.automatic.review'),
          t('admin.automatic.finished'),
          t('admin.automatic.freeMonth'),
        ]}
        empty={t('admin.empty')}
        rows={data.rows.map((r) => [
          <Link key="b" href={`/admin/businesses/${r.business_id}`} className="underline-offset-4 hover:underline">
            {r.business ?? r.business_id}
          </Link>,
          r.phone ?? '—',
          date(r.paid_at),
          r.website ? `${r.website}${r.website_paid_until ? ` · ${date(r.website_paid_until)}` : ''}` : '—',
          r.google_maps ? <Mark key="g" on yes={yes} no={no} /> : r.google_sent ? t('admin.automatic.googleSent') : <Mark key="g" on={false} yes={yes} no={no} />,
          <span key="s" className="inline-flex gap-2">
            FB <Mark on={r.facebook} yes={yes} no={no} /> IG <Mark on={r.instagram} yes={yes} no={no} />
          </span>,
          <Mark key="r" on={r.review_link} yes={yes} no={no} />,
          date(r.finished_at),
          date(r.free_month_ends),
        ])}
      />
      <Pager basePath="/admin/automatic" params={{}} page={page} total={data.total} pageSize={ADMIN_PAGE_SIZE} t={t} />
    </>
  )
}
