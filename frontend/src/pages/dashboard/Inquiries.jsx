import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Inbox, Mail, MessageCircle, Phone } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import { Avatar, Button, EmptyState, Img, Pagination, Select, Skeleton, StatusBadge } from '@/components/ui'
import { useToast } from '@/context/ToastContext'
import { useFetch } from '@/hooks/useFetch'
import { cn, formatDate, timeAgo, whatsappLink } from '@/lib/format'
import { dashboardService } from '@/services'
import { localized } from '@/lib/localize'

const STATUSES = ['new', 'contacted', 'qualified', 'closed']
const CHANNEL = { form: [Mail, 'inquiries.channelForm'], whatsapp: [MessageCircle, 'inquiries.channelWhatsapp'], phone_reveal: [Phone, 'inquiries.channelPhone'] }

export default function Inquiries() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const status = params.get('status') ?? ''
  const { data, loading, setData } = useFetch(() => dashboardService.inquiries({ status, page: params.get('page') }), [params.toString()])
  const [selectedId, setSelectedId] = useState(null)
  const items = data?.data ?? []
  const selected = items.find((i) => i.id === selectedId) ?? items[0]

  const patch = async (inquiry, changes) => {
    setData((d) => ({ ...d, data: d.data.map((x) => (x.id === inquiry.id ? { ...x, ...changes } : x)) }))
    try {
      await dashboardService.updateInquiry(inquiry.id, changes)
    } catch {
      toast.error(t('inquiries.updateError'))
    }
  }

  // Opening a lead marks it as read.
  useEffect(() => {
    if (selected && !selected.is_read) patch(selected, { is_read: true })
  }, [selected?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <PageHeader title={t('inquiries.title')} description={t('inquiries.subtitle')} />

      <div className="mb-4 flex gap-1 overflow-x-auto scrollbar-none">
        {['', ...STATUSES].map((s) => (
          <button key={s} onClick={() => setParams(s ? { status: s } : {})}
            className={cn('rounded-lg px-3.5 py-2 text-sm font-semibold whitespace-nowrap', status === s ? 'bg-navy-900 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200 hover:text-navy-900')}>
            {s ? t(`status.${s}`) : t('common.all')}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : items.length === 0 ? (
        <EmptyState icon={Inbox} title={t('inquiries.emptyTitle')} description={t('inquiries.emptyText')} />
      ) : (
        <div className="card grid overflow-hidden lg:grid-cols-[380px_1fr]">
          <ul className="max-h-[70vh] divide-y divide-slate-100 overflow-y-auto border-b border-slate-100 lg:border-b-0 lg:border-e">
            {items.map((q) => {
              const [Icon] = CHANNEL[q.channel] ?? CHANNEL.form
              return (
                <li key={q.id}>
                  <button onClick={() => setSelectedId(q.id)} className={cn('flex w-full gap-3 px-4 py-4 text-start transition', selected?.id === q.id ? 'bg-navy-50/70' : 'hover:bg-slate-50')}>
                    <Avatar name={q.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={cn('truncate text-sm', q.is_read ? 'font-medium text-navy-800' : 'font-bold text-navy-900')}>{q.name}</p>
                        <span className="shrink-0 text-xs text-slate-400">{timeAgo(q.created_at)}</span>
                      </div>
                      <p className="truncate text-xs text-slate-500 rtl:text-right" dir="auto">{localized(q.property?.title)}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Icon className="size-3.5 text-slate-400" />
                        <StatusBadge status={q.status} />
                        {!q.is_read && <span className="size-2 rounded-full bg-emerald-500" aria-label={t('inquiries.unread')} />}
                      </div>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>

          {selected && (
            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar name={selected.name} />
                  <div>
                    <p className="font-semibold text-navy-900">{selected.name}</p>
                    <p className="text-sm text-slate-500">{t(CHANNEL[selected.channel]?.[1] ?? CHANNEL.form[1])} · {formatDate(selected.created_at, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                  </div>
                </div>
                <Select value={selected.status} onChange={(e) => patch(selected, { status: e.target.value })} className="h-9 w-40 py-1 text-sm" aria-label={t('inquiries.leadStatus')}>
                  {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
                </Select>
              </div>

              {selected.property && (
                <Link to={`/properties/${selected.property.slug}`} className="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                  <Img src={selected.property.thumb} alt="" className="h-12 w-16 rounded-lg object-cover" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900 rtl:text-right" dir="auto">{localized(selected.property.title)}</p>
                    <p className="text-xs text-slate-500">{selected.property.reference}</p>
                  </div>
                </Link>
              )}

              <blockquote className="mt-6 whitespace-pre-line rounded-2xl bg-slate-50 p-5 text-[15px] leading-relaxed text-navy-800" dir="auto">{localized(selected.message)}</blockquote>

              <div className="mt-6 flex flex-wrap gap-2">
                <Button href={`mailto:${selected.email}?subject=${encodeURIComponent(t('inquiries.subject', { title: localized(selected.property?.title) || t('inquiries.subjectFallback') }))}`} onClick={() => selected.status === 'new' && patch(selected, { status: 'contacted' })}>
                  <Mail className="size-4" /> {t('inquiries.replyEmail')}
                </Button>
                {selected.phone && <>
                  <Button variant="whatsapp" href={whatsappLink(selected.phone, t('inquiries.whatsappText', { name: selected.name.split(' ')[0], title: localized(selected.property?.title) }))} target="_blank" rel="noopener noreferrer"
                    onClick={() => selected.status === 'new' && patch(selected, { status: 'contacted' })}>
                    <MessageCircle className="size-4" /> WhatsApp
                  </Button>
                  <Button variant="secondary" href={`tel:${selected.phone}`}><Phone className="size-4" /> <bdi dir="ltr">{selected.phone}</bdi></Button>
                </>}
              </div>
              <p className="mt-3 text-xs text-slate-400"><bdi>{selected.email}</bdi></p>
            </div>
          )}
        </div>
      )}
      <Pagination meta={data?.meta} className="mt-6" onChange={(p) => setParams({ ...(status ? { status } : {}), page: String(p) })} />
    </>
  )
}
