import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { cn, FALLBACK_IMAGE } from '@/lib/format'

export const Spinner = ({ className }) => <Loader2 className={cn('size-5 animate-spin text-navy-400', className)} />

export const PageLoader = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <Spinner className="size-7" />
  </div>
)

export const Skeleton = ({ className }) => <div className={cn('animate-pulse rounded-lg bg-slate-100', className)} />

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-14 text-center', className)}>
      {Icon && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-white shadow-card">
          <Icon className="size-5 text-navy-500" />
        </div>
      )}
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

const TONES = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  navy: 'bg-navy-900 text-white ring-navy-900',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  white: 'bg-white/95 text-navy-900 ring-black/5 backdrop-blur',
}

export function Badge({ tone = 'slate', className, children, dot }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const STATUS_TONE = {
  available: 'emerald', sold: 'slate', rented: 'sky', pending: 'amber', approved: 'emerald',
  rejected: 'rose', new: 'amber', contacted: 'sky', qualified: 'emerald', closed: 'slate',
}
export function StatusBadge({ status, className }) {
  const { t } = useTranslation()
  return <Badge tone={STATUS_TONE[status] ?? 'slate'} dot className={className}>{t(`status.${status}`, { defaultValue: status })}</Badge>
}

export function Avatar({ src, name = '', size = 'md', className }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const dims = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-base', xl: 'size-24 text-2xl' }[size]
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  if (src && src !== failedSrc) {
    return <img src={src} alt={name} onError={() => setFailedSrc(src)} className={cn('shrink-0 rounded-full object-cover ring-2 ring-white', dims, className)} />
  }
  return <div className={cn('flex shrink-0 items-center justify-center rounded-full bg-navy-100 font-semibold text-navy-700 ring-2 ring-white', dims, className)}>{initials}</div>
}

/** <img> with graceful fallback and fade-in. */
export function Img({ src, alt = '', className, ...props }) {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  return (
    <img
      src={error || !src ? FALLBACK_IMAGE : src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setError(true)}
      className={cn('bg-slate-100 transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0', className)}
      {...props}
    />
  )
}
