import { forwardRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/format'

export function Field({ label, error, hint, htmlFor, required, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required && <span className="ms-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{Array.isArray(error) ? error[0] : error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef(function Input({ className, error, icon: Icon, suffix, ...props }, ref) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />}
      <input ref={ref} aria-invalid={error ? true : undefined} className={cn('field', Icon && 'ps-10', suffix && 'pe-14', props.type === 'tel' && ['rtl:text-right', Icon && 'rtl:pr-10 rtl:pl-3.5'], error && 'field-error', className)} {...props} />
      {suffix && <span className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500">{suffix}</span>}
    </div>
  )
})

export const Select = forwardRef(function Select({ className, error, children, icon: Icon, ...props }, ref) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />}
      <select ref={ref} className={cn('field appearance-none pe-10', Icon && 'ps-10', error && 'field-error', className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
    </div>
  )
})

export const Textarea = forwardRef(function Textarea({ className, error, ...props }, ref) {
  return <textarea ref={ref} className={cn('field min-h-28 resize-y', error && 'field-error', className)} {...props} />
})

export function Checkbox({ label, className, ...props }) {
  return (
    <label className={cn('flex cursor-pointer items-center gap-2.5 text-sm text-navy-800', className)}>
      <input type="checkbox" className="size-4 rounded border-slate-300 accent-navy-900" {...props} />
      {label}
    </label>
  )
}

/** Pill toggle group, used for Buy/Rent, bedrooms, etc. */
export function Segmented({ options, value, onChange, className, size = 'md' }) {
  return (
    <div className={cn('inline-flex rounded-xl bg-slate-100 p-1', className)} role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 rounded-lg font-semibold whitespace-nowrap transition',
            size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
            value === o.value ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-navy-800',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
