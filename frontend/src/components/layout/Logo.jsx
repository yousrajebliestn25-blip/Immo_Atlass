import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/format'

export default function Logo({ inverted = false, className }) {
  const { t } = useTranslation()
  return (
    <Link to="/" className={cn('flex items-center gap-2.5', className)} aria-label={t('common.logoHome')}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill={inverted ? '#fff' : '#0b1b33'} />
        <path d="M8 23V14l8-6 8 6v9h-5.5v-5.5h-5V23z" fill={inverted ? '#0b1b33' : '#fff'} />
        <circle cx="23.5" cy="9.5" r="2.5" fill="#10b981" />
      </svg>
      <span dir="ltr" className={cn('text-lg font-extrabold tracking-tight', inverted ? 'text-white' : 'text-navy-900')}>
        Immo<span className="text-emerald-600">Atlas</span>
      </span>
    </Link>
  )
}
