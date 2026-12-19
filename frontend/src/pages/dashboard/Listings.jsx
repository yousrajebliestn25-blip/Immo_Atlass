import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Eye, Home, Inbox, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import { Button, EmptyState, Img, Input, Modal, Pagination, Select, Skeleton, StatusBadge } from '@/components/ui'
import { useToast } from '@/context/ToastContext'
import { useDebounce, useFetch } from '@/hooks/useFetch'
import { parseApiError } from '@/lib/api'
import { cityName, cn, formatDate, formatNumber, formatPrice } from '@/lib/format'
import { dashboardService } from '@/services'
import { localized } from '@/lib/localize'

const TABS = [
  { value: '', label: 'common.all' },
  { value: 'approved', label: 'listings.tabLive' },
  { value: 'pending', label: 'listings.tabPending' },
  { value: 'rejected', label: 'listings.tabRejected' },
]

export default function Listings() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const [q, setQ] = useState(params.get('q') ?? '')
  const debouncedQ = useDebounce(q)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filters = { moderation: params.get('moderation') ?? '', status: params.get('status') ?? '', page: params.get('page') ?? 1, q: debouncedQ }
  const { data, loading, reload, setData } = useFetch(() => dashboardService.listings(filters), [params.toString(), debouncedQ])

  const setParam = (k, v) => {
    const next = new URLSearchParams(params)
    v ? next.set(k, v) : next.delete(k)
    if (k !== 'page') next.delete('page')
    setParams(next)
  }

  const changeStatus = async (listing, status) => {
    try {
      await dashboardService.setStatus(listing.id, status)
      setData((d) => ({ ...d, data: d.data.map((x) => (x.id === listing.id ? { ...x, status } : x)) }))
      toast.success(t('listings.markedAs', { status: t(`status.${status}`) }))
    } catch (e) {
      toast.error(parseApiError(e).message)
    }
  }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await dashboardService.remove(toDelete.id)
      toast.success(t('listings.deleted'))
      setToDelete(null)
      reload()
    } catch (e) {
      toast.error(parseApiError(e).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader title={t('listings.title')} description={t('listings.subtitle')}
        actions={<Button to="/dashboard/listings/new" variant="accent"><Plus className="size-4" /> {t('nav.newListing')}</Button>} />

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-1 overflow-x-auto scrollbar-none">
            {TABS.map((tab) => (
              <button key={tab.value} onClick={() => setParam('moderation', tab.value)}
                className={cn('rounded-lg px-3.5 py-2 text-sm font-semibold whitespace-nowrap', filters.moderation === tab.value ? 'bg-navy-900 text-white' : 'text-slate-500 hover:bg-slate-100')}>
                {t(tab.label)}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Input icon={Search} placeholder={t('listings.searchPlaceholder')} value={q} onChange={(e) => setQ(e.target.value)} className="h-10 md:w-64" />
            <Select value={filters.status} onChange={(e) => setParam('status', e.target.value)} className="h-10">
              <option value="">{t('listings.anyStatus')}</option>
              <option value="available">{t('status.available')}</option>
              <option value="sold">{t('status.sold')}</option>
              <option value="rented">{t('status.rented')}</option>
            </Select>
          </div>
        </div>

        {loading && !data ? (
          <div className="space-y-3 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : data?.data.length === 0 ? (
          <EmptyState className="m-4 border-0" icon={Home} title={t('listings.emptyTitle')} description={t('listings.emptyText')}
            action={<Button to="/dashboard/listings/new"><Plus className="size-4" /> {t('nav.newListing')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-slate-50/70 text-start text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-3">{t('listings.property')}</th>
                  <th className="px-3 py-3">{t('listings.price')}</th>
                  <th className="px-3 py-3">{t('listings.review')}</th>
                  <th className="px-3 py-3">{t('listings.availability')}</th>
                  <th className="px-3 py-3">{t('listings.performance')}</th>
                  <th className="sticky end-0 bg-slate-50 px-3 py-3 text-end">{t('listings.actions')}</th>
                </tr>
              </thead>
              <tbody className={cn('divide-y divide-slate-100', loading && 'opacity-60')}>
                {data?.data.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Img src={p.cover?.thumb} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <Link to={`/dashboard/listings/${p.id}/edit`} className="block max-w-[220px] truncate 2xl:max-w-xs font-semibold text-navy-900 hover:underline rtl:text-right" dir="auto">{localized(p.title)}</Link>
                          <p className="text-xs text-slate-500"><bdi>{p.reference}</bdi> · {cityName(p.city)} · {t('listings.updated', { date: formatDate(p.updated_at) })}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-semibold whitespace-nowrap text-navy-900">{formatPrice(p.price, p.currency, p.rent_period)}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={p.moderation_status} />
                      {p.rejection_reason && <p className="mt-1 max-w-[180px] truncate text-xs text-rose-600" title={localized(p.rejection_reason)}>{localized(p.rejection_reason)}</p>}
                    </td>
                    <td className="px-3 py-3">
                      <Select value={p.status} onChange={(e) => changeStatus(p, e.target.value)} className="h-9 w-28 py-1 text-xs font-semibold" aria-label={t('listings.availability')}>
                        <option value="available">{t('status.available')}</option>
                        <option value="sold">{t('status.sold')}</option>
                        <option value="rented">{t('status.rented')}</option>
                      </Select>
                    </td>
                    <td className="px-3 py-3 text-slate-500 whitespace-nowrap">
                      <span className="me-3"><Eye className="me-1 inline size-3.5" />{formatNumber(p.views_count)}</span>
                      <span><Inbox className="me-1 inline size-3.5" />{p.inquiries_count ?? 0}</span>
                    </td>
                    <td className="sticky end-0 bg-white px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/properties/${p.slug}`} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-navy-900" title={t('common.preview')}><Eye className="size-4" /></Link>
                        <Button to={`/dashboard/listings/${p.id}/edit`} variant="secondary" size="sm"><Pencil className="size-3.5" /> {t('common.edit')}</Button>
                        <button onClick={() => setToDelete(p)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title={t('common.delete')}><Trash2 className="size-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-slate-100 p-4"><Pagination meta={data?.meta} onChange={(p) => setParam('page', String(p))} /></div>
      </div>

      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title={t('listings.deleteTitle')} size="sm"
        footer={<>
          <Button variant="ghost" onClick={() => setToDelete(null)}>{t('common.cancel')}</Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}><Trash2 className="size-4" /> {t('common.delete')}</Button>
        </>}>
        <p className="text-sm text-slate-600">{t('listings.deleteText', { title: localized(toDelete?.title) })}</p>
      </Modal>
    </>
  )
}

