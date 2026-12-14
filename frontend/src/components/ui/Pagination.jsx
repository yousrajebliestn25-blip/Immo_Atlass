import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/format'

/** Works directly with Laravel's paginator `meta`. */
export default function Pagination({ meta, onChange, className }) {
  const { t } = useTranslation()
  if (!meta || meta.last_page <= 1) return null
  const { current_page: page, last_page: last } = meta

  const pages = []
  for (let p = 1; p <= last; p++) {
    if (p === 1 || p === last || Math.abs(p - page) <= 1) pages.push(p)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }

  const btn = 'flex size-10 items-center justify-center rounded-xl text-sm font-semibold transition'
  return (
    <nav className={cn('flex items-center justify-center gap-1.5', className)} aria-label={t('common.pagination')}>
      <button disabled={page === 1} onClick={() => onChange(page - 1)} className={cn(btn, 'text-navy-700 hover:bg-slate-100 disabled:opacity-40')} aria-label={t('common.previousPage')}>
        <ChevronLeft className="size-4 rtl:-scale-x-100" />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="px-1 text-slate-400">…</span>
        ) : (
          <button key={p} onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}
            className={cn(btn, p === page ? 'bg-navy-900 text-white' : 'text-navy-700 hover:bg-slate-100')}>
            {p}
          </button>
        ),
      )}
      <button disabled={page === last} onClick={() => onChange(page + 1)} className={cn(btn, 'text-navy-700 hover:bg-slate-100 disabled:opacity-40')} aria-label={t('common.nextPage')}>
        <ChevronRight className="size-4 rtl:-scale-x-100" />
      </button>
    </nav>
  )
}
