import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LANGUAGES, languageMeta } from '@/i18n'
import { cn } from '@/lib/format'

/**
 * Globe + current language code, opening a list of languages in their own names.
 * `inverted` is for dark backgrounds, `placement="top"` for the bottom of a sidebar.
 */
export default function LanguageSwitcher({ inverted = false, placement = 'bottom', align = 'end', className }) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const current = languageMeta(i18n.resolvedLanguage)

  useEffect(() => {
    if (!open) return
    const onPointer = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const select = (code) => {
    i18n.changeLanguage(code)
    setOpen(false)
  }

  return (
    <div className={cn('relative', className)} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t('common.language')}: ${current.label}`}
        className={cn('flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition',
          inverted ? 'text-white hover:bg-white/10' : 'text-navy-700 hover:bg-slate-100')}
      >
        <Globe className="size-[18px]" />
        <span className="uppercase">{current.code}</span>
        <ChevronDown className={cn('hidden size-3.5 transition sm:block', open && 'rotate-180')} />
      </button>

      {open && (
        <ul
          role="menu"
          className={cn('absolute z-50 w-40 animate-fade-in rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift',
            placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
            align === 'end' ? 'end-0' : 'start-0')}
        >
          {LANGUAGES.map(({ code, label, dir }) => {
            const active = code === current.code
            return (
              <li key={code} role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => select(code)}
                  className={cn('flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium',
                    active ? 'bg-slate-100 text-navy-900' : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900')}
                >
                  <span lang={code} dir={dir}>{label}</span>
                  {active && <Check className="size-4 text-emerald-600" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
