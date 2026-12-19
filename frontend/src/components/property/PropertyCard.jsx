import { useTranslation } from 'react-i18next'
import { memo } from 'react'
import { Link } from 'react-router-dom'
import { BedDouble, Bath, Camera, Heart, MapPin, Maximize2 } from 'lucide-react'
import { Badge, Img } from '@/components/ui'
import { useFavorites } from '@/context/FavoritesContext'
import { cityName, cn, formatArea, formatPrice, typeLabel } from '@/lib/format'
import { localized } from '@/lib/localize'

export function FavoriteButton({ id, className }) {
  const { t } = useTranslation()
  const { isFavorite, toggle } = useFavorites()
  const active = isFavorite(id)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggle(id)
      }}
      aria-pressed={active}
      aria-label={active ? t('property.removeFavorite') : t('property.saveFavorite')}
      className={cn('flex size-9 items-center justify-center rounded-full bg-white/95 shadow-sm backdrop-blur transition hover:scale-110', className)}
    >
      <Heart className={cn('size-[18px] transition', active ? 'fill-rose-500 text-rose-500' : 'text-navy-800')} />
    </button>
  )
}

function PropertyCard({ property: p, active, onHover, layout = 'grid' }) {
  const { t } = useTranslation()
  const area = p.surface_area ?? p.land_area
  const horizontal = layout === 'row'

  return (
    <Link
      to={`/properties/${p.slug}`}
      onMouseEnter={() => onHover?.(p.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cn(
        'group relative flex overflow-hidden rounded-2xl bg-white transition duration-300',
        horizontal ? 'flex-col sm:flex-row' : 'flex-col',
        active ? 'ring-2 ring-navy-900 shadow-lift' : 'ring-1 ring-slate-200/80 hover:shadow-lift hover:ring-slate-300',
      )}
    >
      <div className={cn('relative overflow-hidden', horizontal ? 'aspect-[4/3] sm:aspect-auto sm:w-72 sm:shrink-0' : 'aspect-[4/3]')}>
        <Img src={p.cover?.url} alt={localized(p.title)} className="size-full object-cover transition duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone="white">{p.transaction_type === 'rent' ? t('property.forRent') : t('property.forSale')}</Badge>
          {p.is_featured && <Badge tone="amber" className="bg-amber-400 text-amber-950 ring-amber-400">{t('property.featured')}</Badge>}
          {p.status !== 'available' && <Badge tone="navy">{t(`status.${p.status}`)}</Badge>}
        </div>
        <FavoriteButton id={p.id} className="absolute end-3 top-3" />
        {p.images_count > 0 && (
          <span className="absolute bottom-3 end-3 flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
            <Camera className="size-3" /> {p.images_count}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-lg font-bold tracking-tight text-navy-900">{formatPrice(p.price, p.currency, p.rent_period)}</p>
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">{typeLabel(p.property_type)}</span>
        </div>
        <h3 className="mt-1 truncate text-[15px] font-semibold text-navy-800 rtl:text-right" dir="auto">{localized(p.title)}</h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">{[localized(p.neighborhood), cityName(p.city)].filter(Boolean).join(t('units.listSeparator'))}</span>
        </p>
        {horizontal && <p className="mt-3 line-clamp-2 text-sm text-slate-500 rtl:text-right" dir="auto">{localized(p.excerpt)}</p>}

        <div className="mt-auto pt-4">
          <div className="flex items-center gap-4 border-t border-slate-100 pt-3.5 text-sm text-slate-600 [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
            {p.bedrooms != null && <span><BedDouble className="size-4 text-slate-400" /> {t('property.bedShort', { n: p.bedrooms })}</span>}
            {p.bathrooms != null && <span><Bath className="size-4 text-slate-400" /> {t('property.bathShort', { n: p.bathrooms })}</span>}
            {area && <span><Maximize2 className="size-4 text-slate-400" /> {formatArea(area)}</span>}
          </div>
        </div>
      </div>
    </Link>
  )
}

export default memo(PropertyCard)

export function PropertyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200/80">
      <div className="aspect-[4/3] animate-pulse bg-slate-100" />
      <div className="space-y-2.5 p-5">
        <div className="h-5 w-1/2 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-2/5 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  )
}
