import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pencil, Search, Trash2, UserPlus, Users as UsersIcon } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import UserFormModal from '@/components/admin/UserFormModal'
import { Avatar, Badge, Button, EmptyState, Input, Modal, Pagination, Select, Skeleton } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useDebounce, useFetch } from '@/hooks/useFetch'
import { parseApiError } from '@/lib/api'
import { cn, formatDate, timeAgo } from '@/lib/format'
import { ROLES } from '@/lib/validation'
import { adminService } from '@/services'

const ROLE_TONE = { admin: 'navy', agency: 'sky', owner: 'emerald', client: 'slate' }

export default function Users() {
  const { t } = useTranslation()
  const { user: me, refresh } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const debouncedQ = useDebounce(q)
  const role = params.get('role') ?? ''
  const { data, loading, setData, reload } = useFetch(() => adminService.users({ role, q: debouncedQ, page: params.get('page') }), [params.toString(), debouncedQ])
  const [editing, setEditing] = useState(null) // null = closed, {} = new user, { user } = edit
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const onSaved = () => {
    if (editing.user?.id === me.id) refresh()
    setEditing(null)
    reload()
  }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await adminService.deleteUser(toDelete.id)
      toast.success(t('users.deleted', { name: toDelete.name }))
      setToDelete(null)
      // Deleting the last row of a later page would otherwise leave that page empty.
      const page = data.meta.current_page
      if (data.data.length === 1 && page > 1) setParams({ ...(role ? { role } : {}), page: String(page - 1) })
      else reload()
    } catch (e) {
      toast.error(parseApiError(e).message)
    } finally {
      setDeleting(false)
    }
  }

  const update = async (u, changes) => {
    try {
      const res = await adminService.updateUser(u.id, changes)
      setData((d) => ({ ...d, data: d.data.map((x) => (x.id === u.id ? { ...x, ...res.data } : x)) }))
      toast.success(changes.is_active === false ? t('users.suspended', { name: u.name }) : changes.is_active ? t('users.reactivated', { name: u.name }) : t('users.roleUpdated'))
    } catch (e) {
      toast.error(parseApiError(e).message)
    }
  }

  return (
    <>
      <PageHeader title={t('users.title')} description={t('users.subtitle')}
        actions={<Button variant="accent" onClick={() => setEditing({})}><UserPlus className="size-4" /> {t('users.add')}</Button>} />

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
          <Input icon={Search} placeholder={t('users.searchPlaceholder')} value={q} onChange={(e) => setQ(e.target.value)} className="h-10 sm:w-72" />
          <Select value={role} onChange={(e) => setParams(e.target.value ? { role: e.target.value } : {})} className="h-10">
            <option value="">{t('users.allRoles')}</option>
            {ROLES.map((v) => <option key={v} value={v}>{t(`roles.${v}`)}</option>)}
          </Select>
        </div>

        {loading && !data ? (
          <div className="space-y-3 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : data?.data.length === 0 ? (
          <EmptyState className="m-4 border-0" icon={UsersIcon} title={t('users.emptyTitle')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-sm">
              <thead className="bg-slate-50/70 text-start text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-3">{t('users.user')}</th><th className="px-4 py-3">{t('users.role')}</th><th className="px-4 py-3">{t('users.agency')}</th><th className="px-4 py-3">{t('users.listings')}</th><th className="px-4 py-3">{t('users.lastSeen')}</th><th className="px-4 py-3">{t('users.status')}</th><th className="sticky end-0 bg-slate-50 px-4 py-3 text-end">{t('listings.actions')}</th></tr>
              </thead>
              <tbody className={cn('divide-y divide-slate-100', loading && 'opacity-60')}>
                {data?.data.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={u.avatar_url} name={u.name} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-navy-900">{u.name}{u.id === me.id && <span className="ms-1.5 text-xs font-normal text-slate-400">{t('users.you')}</span>}</p>
                          <p className="truncate text-xs text-slate-500"><bdi>{u.email}</bdi> · {t('users.joined', { date: formatDate(u.created_at) })}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Select value={u.role.slug} disabled={u.id === me.id} onChange={(e) => update(u, { role: e.target.value })} className="h-8 w-36 py-0.5 text-xs font-semibold" aria-label={t('users.role')}>
                        {ROLES.map((v) => <option key={v} value={v}>{t(`roles.${v}`)}</option>)}
                      </Select>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.agency?.name ?? <span className="text-slate-300">—</span>}</td>
                    <td className="px-4 py-3"><Badge tone={u.listings_count ? ROLE_TONE[u.role.slug] : 'slate'}>{u.listings_count ?? 0}</Badge></td>
                    <td className="px-4 py-3 text-slate-500">{timeAgo(u.last_login_at) || '—'}</td>
                    <td className="px-4 py-3">
                      <button disabled={u.id === me.id} onClick={() => update(u, { is_active: !u.is_active })}
                        className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-40', u.is_active ? 'bg-emerald-500' : 'bg-slate-300')}
                        role="switch" aria-checked={u.is_active} aria-label={u.is_active ? t('users.suspend') : t('users.activate')}>
                        <span className={cn('inline-block size-5 rounded-full bg-white shadow transition', u.is_active ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0.5 rtl:-translate-x-0.5')} />
                      </button>
                    </td>
                    <td className="sticky end-0 bg-white px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setEditing({ user: u })} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-navy-900" title={t('common.edit')} aria-label={`${t('common.edit')} — ${u.name}`}><Pencil className="size-4" /></button>
                        <button onClick={() => setToDelete(u)} disabled={u.id === me.id} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:pointer-events-none disabled:opacity-30" title={t('common.delete')} aria-label={`${t('common.delete')} — ${u.name}`}><Trash2 className="size-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-slate-100 p-4"><Pagination meta={data?.meta} onChange={(p) => setParams({ ...(role ? { role } : {}), page: String(p) })} /></div>
      </div>

      {editing && <UserFormModal user={editing.user} isSelf={editing.user?.id === me.id} onClose={() => setEditing(null)} onSaved={onSaved} />}

      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title={t('users.deleteTitle')} size="sm"
        footer={<>
          <Button variant="ghost" onClick={() => setToDelete(null)}>{t('common.cancel')}</Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}><Trash2 className="size-4" /> {t('common.delete')}</Button>
        </>}>
        <p className="text-sm text-slate-600">{t('users.deleteText', { name: toDelete?.name })}</p>
      </Modal>
    </>
  )
}
