import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BadgeCheck, Check, ExternalLink, ListChecks, MapPin, Star, X } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import { Avatar, Badge, Button, EmptyState, Field, Img, Modal, Pagination, Skeleton, StatusBadge, Textarea } from '@/components/ui'
import { useToast } from '@/context/ToastContext'
import { useFetch } from '@/hooks/useFetch'
import { parseApiError } from '@/lib/api'
import { cityName, cn, formatArea, formatPrice, timeAgo, typeLabel } from '@/lib/format'
import { adminService } from '@/services'
import { localized } from '@/lib/localize'

const TABS = [['pending', 'moderation.tabPending'], ['approved', 'moderation.tabApproved'], ['rejected', 'moderation.tabRejected']]
const REASONS = ['moderation.reason1', 'moderation.reason2', 'moderation.reason3', 'moderation.reason4']

export default function Moderation() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const tab = params.get('moderation') ?? 'pending'
  const toast = useToast()
  const { data, loading, reload } = useFetch(() => adminService.listings({ moderation: tab, page: params.get('page') }), [params.toString()])
  const [rejecting, setRejecting] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)

  const approve = async (p) => {
    setBusy(p.id)
    try {
      await adminService.approve(p.id)
      toast.success(t('moderation.nowLive', { title: localized(p.title) }))
      reload()
    } catch (e) {
      toast.error(parseApiError(e).message)
    } finally {
      setBusy(null)
    }
  }

  const reject = async () => {
    setBusy(rejecting.id)
    setError(null)
    try {
      await adminService.reject(rejecting.id, reason)
      toast.success(t('moderation.rejectedToast'))
      setRejecting(null)
      setReason('')
      reload()
    } catch (e) {
      setError(parseApiError(e).errors.reason ?? parseApiError(e).message)
    } finally {
      setBusy(null)
    }
  }

  const toggleFeature = async (p) => {
    await adminService.feature(p.id, !p.is_featured)
    toast.success(p.is_featured ? t('moderation.unfeatured') : t('moderation.featuredToast'))
    reload()
  }

  return (
    <>
      <PageHeader title={t('moderation.title')} description={t('moderation.subtitle')} />

      <div className="mb-6 flex gap-1">
        {TABS.map(([v, l]) => (
          <button key={v} onClick={() => setParams({ moderation: v })}
            className={cn('rounded-lg px-4 py-2 text-sm font-semibold', tab === v ? 'bg-navy-900 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200 hover:text-navy-900')}>
            {t(l)}{v === 'pending' && data?.meta && tab === 'pending' ? ` (${data.meta.total})` : ''}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="space-y-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}</div>
      ) : data?.data.length === 0 ? (
        <EmptyState icon={ListChecks} title={tab === 'pending' ? t('moderation.clearTitle') : t('moderation.nothing')} description={tab === 'pending' ? t('moderation.clearText') : undefined} />
      ) : (
        <div className={cn('space-y-4', loading && 'opacity-60')}>
          {data.data.map((p) => (
            <article key={p.id} className="card overflow-hidden">
              <div className="grid lg:grid-cols-[320px_1fr]">
                <div className="grid grid-cols-3 grid-rows-2 gap-1 bg-slate-100 p-1">
                  {(p.images ?? []).slice(0, 4).map((img, i) => (
                    <Img key={img.id} src={i === 0 ? img.md : img.thumb} alt="" className={cn('size-full object-cover', i === 0 ? 'col-span-3 h-40' : 'h-20')} />
                  ))}
                  {!p.images?.length && <div className="col-span-3 row-span-2 flex h-60 items-center justify-center text-sm text-rose-600">{t('moderation.noPhotos')}</div>}
                </div>

                <div className="flex flex-col p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={p.moderation_status} />
                        <Badge>{typeLabel(p.property_type)} · {p.transaction_type === 'rent' ? t('moderation.rent') : t('moderation.sale')}</Badge>
                        {p.is_featured && <Badge tone="amber">{t('property.featured')}</Badge>}
                        <span className="text-xs text-slate-400"><bdi>{p.reference}</bdi> · {t('moderation.submitted', { time: timeAgo(p.updated_at) })}</span>
                      </div>
                      <h2 className="mt-2 text-lg font-bold text-navy-900 rtl:text-right" dir="auto">{localized(p.title)}</h2>
                      <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin className="size-3.5" />{[localized(p.neighborhood), cityName(p.city)].filter(Boolean).join(t('units.listSeparator'))}</p>
                    </div>
                    <p className="text-xl font-bold text-navy-900">{formatPrice(p.price, p.currency, p.rent_period)}</p>
                  </div>

                  <p className="mt-3 line-clamp-3 text-sm text-slate-600" dir="auto">{localized(p.description)}</p>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                    {p.surface_area && <span>{t('moderation.living', { area: formatArea(p.surface_area) })}</span>}
                    {p.land_area && <span>{t('moderation.landArea', { area: formatArea(p.land_area) })}</span>}
                    {p.bedrooms != null && <span>{t('moderation.bedrooms', { count: p.bedrooms })}</span>}
                    <span>{t('moderation.photos', { count: p.images_count })}</span>
                    <span>{t('moderation.amenities', { count: p.features?.length ?? 0 })}</span>
                  </div>

                  {p.rejection_reason && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{t('moderation.rejectedReason', { reason: localized(p.rejection_reason) })}</p>}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 lg:mt-auto">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={p.agent?.avatar_url} name={p.agent?.name} size="sm" />
                      <div className="text-sm">
                        <p className="font-semibold text-navy-900">{p.agent?.name}</p>
                        <p className="flex items-center gap-1 text-xs text-slate-500">
                          {p.agency?.name ?? t('contact.privateOwner')}
                          {p.agency?.is_verified && <BadgeCheck className="size-3.5 text-emerald-600" />}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="ghost" size="sm" to={`/properties/${p.slug}`} target="_blank"><ExternalLink className="size-4 rtl:-scale-x-100" /> {t('common.preview')}</Button>
                      {p.moderation_status === 'approved' && (
                        <Button variant="secondary" size="sm" onClick={() => toggleFeature(p)}><Star className={cn('size-4', p.is_featured && 'fill-amber-400 text-amber-400')} /> {p.is_featured ? t('moderation.unfeature') : t('moderation.feature')}</Button>
                      )}
                      {p.moderation_status !== 'rejected' && (
                        <Button variant="secondary" size="sm" onClick={() => { setRejecting(p); setReason(''); setError(null) }}><X className="size-4" /> {t('moderation.reject')}</Button>
                      )}
                      {p.moderation_status !== 'approved' && (
                        <Button variant="accent" size="sm" loading={busy === p.id} onClick={() => approve(p)}><Check className="size-4" /> {t('moderation.approve')}</Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} className="mt-8" onChange={(pg) => setParams({ moderation: tab, page: String(pg) })} />

      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title={t('moderation.rejectTitle')} description={localized(rejecting?.title)}
        footer={<>
          <Button variant="ghost" onClick={() => setRejecting(null)}>{t('common.cancel')}</Button>
          <Button variant="danger" loading={busy === rejecting?.id} onClick={reject}>{t('moderation.rejectConfirm')}</Button>
        </>}>
        <p className="mb-3 text-sm text-slate-500">{t('moderation.rejectHint')}</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button key={r} type="button" onClick={() => setReason(t(r))} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-navy-300 hover:text-navy-900">{t(r)}</button>
          ))}
        </div>
        <Field label={t('moderation.reasonLabel')} error={error}><Textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} error={error} /></Field>
      </Modal>
    </>
  )
}
