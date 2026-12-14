import { useTranslation } from 'react-i18next'
import { useId, useMemo, useState } from 'react'
import { cn, formatDate, formatNumber } from '@/lib/format'

export function StatCard({ label, value, icon: Icon, hint, tone = 'navy' }) {
  useTranslation() // re-format numbers on language change
  const tones = { navy: 'bg-navy-50 text-navy-700', emerald: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', sky: 'bg-sky-50 text-sky-700' }
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {Icon && <span className={cn('flex size-9 items-center justify-center rounded-xl', tones[tone])}><Icon className="size-[18px]" /></span>}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-navy-900">{typeof value === 'number' ? formatNumber(value) : value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

/** Dependency-free responsive area chart with hover tooltip. */
export function AreaChart({ data = [], height = 220, color = '#0b1b33', metric = 'views' }) {
  const { t } = useTranslation()
  const id = useId()
  const [hover, setHover] = useState(null)
  const W = 640
  const H = height
  const pad = { t: 16, r: 8, b: 26, l: 8 }

  const { points, max } = useMemo(() => {
    const max = Math.max(1, ...data.map((d) => d.value))
    const step = (W - pad.l - pad.r) / Math.max(1, data.length - 1)
    return {
      max,
      points: data.map((d, i) => ({ ...d, x: pad.l + i * step, y: pad.t + (1 - d.value / max) * (H - pad.t - pad.b) })),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, H])

  if (!data.length) return <div style={{ height }} className="animate-pulse rounded-xl bg-slate-50" />

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ')
  const area = `${line} L${points.at(-1).x},${H - pad.b} L${points[0].x},${H - pad.b} Z`
  const ticks = [0, Math.floor(points.length / 2), points.length - 1]
  const h = hover != null ? points[hover] : null

  return (
    <div className="relative" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const x = ((e.clientX - rect.left) / rect.width) * W
          let best = 0
          points.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(points[best].x - x)) best = i })
          setHover(best)
        }}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.18" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={pad.l} x2={W - pad.r} y1={pad.t + f * (H - pad.t - pad.b)} y2={pad.t + f * (H - pad.t - pad.b)} stroke="#e2e8f0" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={area} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {h && <line x1={h.x} x2={h.x} y1={pad.t} y2={H - pad.b} stroke={color} strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />}
      </svg>
      {h && (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg bg-navy-900 px-2.5 py-1.5 text-xs text-white shadow-lift"
          style={{ left: `${(h.x / W) * 100}%`, top: `${(h.y / H) * 100}%`, marginTop: -8 }}>
          <bdi><span className="font-semibold">{formatNumber(h.value)}</span> {t(`chart.${metric}`)}</bdi>
          <span className="block text-white/60">{formatDate(h.date, { day: 'numeric', month: 'short' })}</span>
        </div>
      )}
      <div className="mt-1 flex justify-between text-[11px] text-slate-400">
        {ticks.map((i) => <span key={i}>{formatDate(points[i].date, { day: 'numeric', month: 'short' })}</span>)}
      </div>
      <span className="sr-only">{t(metric === 'views' ? 'chart.peakViews' : 'chart.peakInquiries', { n: formatNumber(max) })}</span>
    </div>
  )
}

/** Horizontal bar list for categorical breakdowns. */
export function BarList({ data = {}, formatLabel = (k) => k, color = 'bg-navy-900' }) {
  useTranslation()
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1])
  const max = Math.max(1, ...entries.map(([, v]) => v))
  return (
    <ul className="space-y-3">
      {entries.map(([k, v]) => (
        <li key={k}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="font-medium text-navy-800">{formatLabel(k)}</span>
            <span className="tabular-nums text-slate-500">{formatNumber(v)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={cn('h-full rounded-full', color)} style={{ width: `${(v / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Panel({ title, action, children, className }) {
  return (
    <section className={cn('card p-6', className)}>
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-navy-900">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
