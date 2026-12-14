import { forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/format'

const VARIANTS = {
  primary: 'bg-navy-900 text-white hover:bg-navy-800 shadow-sm shadow-navy-900/20',
  accent: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-700/20',
  secondary: 'bg-white text-navy-900 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-xs',
  ghost: 'text-navy-700 hover:bg-slate-100',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
  whatsapp: 'bg-[#25D366] text-white hover:bg-[#1ebe5b] shadow-sm',
}
const SIZES = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2 rounded-xl',
  icon: 'size-10 rounded-xl',
}

export const buttonClass = (variant = 'primary', size = 'md', className) =>
  cn(
    'inline-flex items-center justify-center font-semibold whitespace-nowrap transition duration-150 active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className,
  )

const Button = forwardRef(function Button({ variant, size, loading, className, children, to, href, ...props }, ref) {
  const cls = buttonClass(variant, size, className)
  const content = (
    <>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </>
  )
  if (to) return <Link ref={ref} to={to} className={cls} {...props}>{content}</Link>
  if (href) return <a ref={ref} href={href} className={cls} {...props}>{content}</a>
  return (
    <button ref={ref} className={cls} disabled={loading || props.disabled} {...props}>
      {content}
    </button>
  )
})

export default Button
