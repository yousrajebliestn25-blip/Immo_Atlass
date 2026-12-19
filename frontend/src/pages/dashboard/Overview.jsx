import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Heart, Home, Inbox, Plus } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import { AreaChart, Panel, StatCard } from '@/components/charts'
import { Button, EmptyState, Img, Segmented, Skeleton } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useFetch } from '@/hooks/useFetch'
import { formatNumber } from '@/lib/format'
import { dashboardService } from '@/services'
import { localized } from '@/lib/localize'

export const PERIODS = [7, 30, 90]

export default function Overview() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [days, setDays] = useState(30)
  const { data, loading } = useFetch(() => dashboardService.stats(days), [days])
  const s = data?.data
  const k = s?.kpis

  return (
    <>
      <PageHeader
        title={t(new Date().getHours() < 12 ? 'overview.morning' : 'overview.afternoon', { name: user?.name?.split(' ')[0] })}
        description={t('overview.subtitle')}
        actions={<>
          <Segmented size="sm" value={days} onChange={setDays} options={PERIODS.map((value) => ({ value, label: t(`overview.period_${value}`) }))} />
          <Button to="/dashboard/listings/new" variant="accent" size="sm"><Plus className="size-4" /> {t('nav.newListing')}</Button>
        </>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading && !k ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />) : <>
          <StatCard label={t('overview.liveListings')} value={k.listings_live} icon={Home} hint={t('overview.liveHint', { pending: formatNumber(k.listings_pending), total: formatNumber(k.listings_total) })} />
          <StatCard label={t('overview.views', { days })} value={k.views_period} icon={Eye} tone="sky" />
          <StatCard label={t('overview.inquiries', { days })} value={k.inquiries_period} icon={Inbox} tone="emerald" hint={t('overview.awaiting', { n: formatNumber(k.inquiries_new) })} />
          <StatCard label={t('overview.saved')} value={k.favorites_total} icon={Heart} tone="amber" />
        </>}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title={t('overview.listingViews')} className="xl:col-span-2">
          <AreaChart data={s?.views_series ?? []} metric="views" />
        </Panel>
        <Panel title={t('overview.inquiriesPanel')}>
          <AreaChart data={s?.inquiries_series ?? []} metric="inquiries" color="#059669" height={180} />
          {k?.inquiries_new > 0 && (
            <Link to="/dashboard/inquiries?status=new" className="mt-4 flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100">
              {t('overview.newLeads', { count: k.inquiries_new })} <span className="inline-block rtl:-scale-x-100">→</span>
            </Link>
          )}
        </Panel>
      </div>

      <Panel title={t('overview.top')} className="mt-6" action={<Link to="/dashboard/listings" className="text-sm font-semibold text-navy-700 hover:underline">{t('overview.allListings')}</Link>}>
        {s?.top_listings?.length === 0 ? (
          <EmptyState icon={Home} title={t('overview.noLiveTitle')} description={t('overview.noLiveText')} action={<Button to="/dashboard/listings/new">{t('overview.create')}</Button>} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {(s?.top_listings ?? []).map((p, i) => (
              <li key={p.id} className="flex items-center gap-4 py-3">
                <span className="w-5 text-sm font-semibold text-slate-400">{i + 1}</span>
                <Img src={p.thumb} alt="" className="h-12 w-16 rounded-lg object-cover" />
                <Link to={`/properties/${p.slug}`} className="min-w-0 flex-1 truncate font-medium text-navy-900 hover:underline rtl:text-right" dir="auto">{localized(p.title)}</Link>
                <span className="hidden text-sm text-slate-500 sm:block"><Eye className="me-1 inline size-4" />{formatNumber(p.views)}</span>
                <span className="text-sm text-slate-500"><Inbox className="me-1 inline size-4" />{p.inquiries}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  )
}
