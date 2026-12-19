import { useTranslation } from 'react-i18next'
import { Compass } from 'lucide-react'
import { Button } from '@/components/ui'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-navy-50"><Compass className="size-7 text-navy-700" /></div>
      <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-emerald-700">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy-900">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-md text-slate-500">{t('notFound.text')}</p>
      <div className="mt-8 flex gap-3">
        <Button to="/">{t('notFound.home')}</Button>
        <Button to="/search" variant="secondary">{t('notFound.browse')}</Button>
      </div>
    </div>
  )
}
