import { useTranslation } from 'react-i18next'
import { BadgeCheck, Building2, Globe, Mail, MapPin, Phone, ShieldAlert } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import { Badge, Button, EmptyState, Skeleton } from '@/components/ui'
import { useToast } from '@/context/ToastContext'
import { useFetch } from '@/hooks/useFetch'
import { cityName, formatDate } from '@/lib/format'
import { adminService } from '@/services'
import { localized } from '@/lib/localize'

export default function Agencies() {
  const { t } = useTranslation()
  const toast = useToast()
  const { data, loading, setData } = useFetch(() => adminService.agencies(), [])

  const verify = async (a, value) => {
    const res = await adminService.verifyAgency(a.id, value)
    setData((d) => ({ ...d, data: d.data.map((x) => (x.id === a.id ? { ...x, ...res.data } : x)) }))
    toast.success(t(value ? 'agencies.verifiedToast' : 'agencies.removedToast', { name: a.name }))
  }

  return (
    <>
      <PageHeader title={t('agencies.title')} description={t('agencies.subtitle')} />

      {loading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}</div>
      ) : data?.data.length === 0 ? (
        <EmptyState icon={Building2} title={t('agencies.emptyTitle')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.data.map((a) => (
            <article key={a.id} className="card flex flex-col p-6">
              <div className="flex items-start gap-4">
                {a.logo_url ? <img src={a.logo_url} alt="" className="size-14 rounded-xl object-cover" /> : <div className="flex size-14 items-center justify-center rounded-xl bg-navy-50"><Building2 className="size-6 text-navy-600" /></div>}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-navy-900">{a.name}</h2>
                    {a.is_verified ? <Badge tone="emerald"><BadgeCheck className="size-3.5" /> {t('agencies.verified')}</Badge> : <Badge tone="amber"><ShieldAlert className="size-3.5" /> {t('agencies.unverified')}</Badge>}
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">{t('agencies.owner', { name: a.owner?.name ?? '—' })} · {t('agencies.since', { date: formatDate(a.created_at) })}</p>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{t('agencies.listings')}</dt><dd className="text-lg font-bold text-navy-900">{a.properties_count ?? 0}</dd></div>
                <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{t('agencies.agents')}</dt><dd className="text-lg font-bold text-navy-900">{a.agents_count ?? 0}</dd></div>
              </dl>

              <ul className="mt-5 space-y-1.5 text-sm text-slate-600">
                <li className="flex items-center gap-2"><ShieldAlert className="size-4 text-slate-400" /> ICE / RC: <span className="font-mono text-navy-900"><bdi>{a.registration_number ?? t('agencies.notProvided')}</bdi></span></li>
                {a.city && <li className="flex items-center gap-2"><MapPin className="size-4 text-slate-400" /> <bdi>{localized(a.address) || cityName(a.city)}</bdi></li>}
                {a.phone && <li className="flex items-center gap-2"><Phone className="size-4 text-slate-400" /> <bdi dir="ltr">{a.phone}</bdi></li>}
                {a.email && <li className="flex items-center gap-2"><Mail className="size-4 text-slate-400" /> <bdi>{a.email}</bdi></li>}
                {a.website && <li className="flex items-center gap-2"><Globe className="size-4 text-slate-400" /> <a href={a.website} target="_blank" rel="noopener noreferrer" className="hover:underline"><bdi>{a.website.replace(/^https?:\/\//, '')}</bdi></a></li>}
              </ul>

              <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
                {a.is_verified
                  ? <Button variant="ghost" size="sm" onClick={() => verify(a, false)}>{t('agencies.remove')}</Button>
                  : <Button variant="accent" size="sm" onClick={() => verify(a, true)}><BadgeCheck className="size-4" /> {t('agencies.verify')}</Button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
