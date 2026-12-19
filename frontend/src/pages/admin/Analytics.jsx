import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Eye, Home, Inbox, ListChecks, Users } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import { AreaChart, BarList, Panel, StatCard } from '@/components/charts'
import { Segmented, Skeleton } from '@/components/ui'
import { useFetch } from '@/hooks/useFetch'
import { useCities } from '@/hooks/useLookups'
import { cityName, typeLabel } from '@/lib/format'
import { adminService } from '@/services'
import { PERIODS } from '@/pages/dashboard/Overview'

export default function Analytics() {
  const { t } = useTranslation()
  const [days, setDays] = useState(30)
  const { data, loading } = useFetch(() => adminService.analytics(days), [days])
  const a = data?.data
  const k = a?.kpis
  const cities = useCities()

  return (
    <>
      <PageHeader title={t('analytics.title')} description={t('analytics.subtitle')}
        actions={<Segmented size="sm" value={days} onChange={setDays} options={PERIODS.map((value) => ({ value, label: t(`overview.period_${value}`) }))} />} />

      {k?.listings_pending > 0 && (
        <Link to="/admin/moderation" className="mb-6 flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 hover:bg-amber-100">
          <span className="flex items-center gap-2 font-semibold"><ListChecks className="size-4" /> {t('analytics.waiting', { count: k.listings_pending })}</span>
          <span className="font-semibold">{t('analytics.openQueue')} <span className="inline-block rtl:-scale-x-100">→</span></span>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {loading && !k ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />) : <>
          <StatCard label={t('analytics.liveListings')} value={k.listings_live} icon={Home} />
          <StatCard label={t('analytics.pending')} value={k.listings_pending} icon={ListChecks} tone="amber" />
          <StatCard label={t('overview.views', { days })} value={k.views_period} icon={Eye} tone="sky" />
          <StatCard label={t('overview.inquiries', { days })} value={k.inquiries_period} icon={Inbox} tone="emerald" />
          <StatCard label={t('analytics.users')} value={k.users_total} icon={Users} />
          <StatCard label={t('analytics.agencies')} value={k.agencies_total} icon={Building2} />
        </>}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title={t('analytics.pageViews')} className="xl:col-span-2"><AreaChart data={a?.views_series ?? []} metric="views" /></Panel>
        <Panel title={t('analytics.perDay')}><AreaChart data={a?.inquiries_series ?? []} metric="inquiries" color="#059669" height={220} /></Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title={t('analytics.byCity')}><BarList data={a?.by_city ?? {}} formatLabel={(slug) => cityName(cities.find((c) => c.slug === slug) ?? { slug })} /></Panel>
        <Panel title={t('analytics.byType')}><BarList data={a?.by_type ?? {}} formatLabel={typeLabel} color="bg-emerald-600" /></Panel>
        <Panel title={t('analytics.byModeration')}>
          <BarList data={a?.by_moderation ?? {}} formatLabel={(s) => t(`status.${s}`, { defaultValue: s })} color="bg-amber-500" />
        </Panel>
      </div>
    </>
  )
}
