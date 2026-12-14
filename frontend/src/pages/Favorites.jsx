import { useTranslation } from 'react-i18next'
import { Heart } from 'lucide-react'
import PropertyCard, { PropertyCardSkeleton } from '@/components/property/PropertyCard'
import { Button, EmptyState } from '@/components/ui'
import { useFavorites } from '@/context/FavoritesContext'
import { useFetch } from '@/hooks/useFetch'
import { favoriteService } from '@/services'

export default function Favorites() {
  const { t } = useTranslation()
  const { data, loading } = useFetch(() => favoriteService.list(), [])
  const { isFavorite } = useFavorites()
  // Hide cards as soon as they are un-hearted, without refetching.
  const items = (data?.data ?? []).filter((p) => isFavorite(p.id))

  return (
    <div className="container-page py-12">
      <h1 className="text-3xl font-bold tracking-tight text-navy-900">{t('favorites.title')}</h1>
      <p className="mt-1 text-slate-500">{t('favorites.subtitle')}</p>

      <div className="mt-10">
        {loading && !data ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <PropertyCardSkeleton key={i} />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={Heart} title={t('favorites.emptyTitle')} description={t('favorites.emptyText')} action={<Button to="/search">{t('favorites.start')}</Button>} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <PropertyCard key={p.id} property={p} />)}</div>
        )}
      </div>
    </div>
  )
}
