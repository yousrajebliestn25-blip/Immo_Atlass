import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, Bath, BedDouble, Building, CalendarDays, Car, ChevronRight, Eye, Layers, MapPin, Maximize2, Share2, Sofa, Trees,
} from 'lucide-react'
import ImageGallery from '@/components/property/ImageGallery'
import MortgageCalculator from '@/components/property/MortgageCalculator'
import ContactAgent from '@/components/property/ContactAgent'
import PropertyMap from '@/components/property/PropertyMap'
import PropertyCard, { FavoriteButton } from '@/components/property/PropertyCard'
import { Badge, Button, EmptyState, PageLoader, StatusBadge } from '@/components/ui'
import { useFetch } from '@/hooks/useFetch'
import { useToast } from '@/context/ToastContext'
import { featureIcon } from '@/lib/icons'
import { cityName, currencyLabel, featureName, formatArea, formatDate, formatNumber, formatPrice, typeLabel } from '@/lib/format'
import { propertyService } from '@/services'
import { localized } from '@/lib/localize'

export default function PropertyDetail() {
  const { t } = useTranslation()
  const { slug } = useParams()
  const toast = useToast()
  const { data, loading, error } = useFetch(() => propertyService.show(slug), [slug], { keepPrevious: false })
  const similar = useFetch(() => propertyService.similar(slug), [slug])

  if (loading) return <PageLoader />
  if (error || !data) {
    return (
      <div className="container-page py-24">
        <EmptyState title={t('property.unavailableTitle')} description={t('property.unavailableText')}
          action={<Button to="/search">{t('property.browse')}</Button>} />
      </div>
    )
  }

  const p = data.data
  const isSale = p.transaction_type === 'sale'

  const facts = [
    p.surface_area && [Maximize2, t('property.livingArea'), formatArea(p.surface_area)],
    p.land_area && [Trees, t('property.landArea'), formatArea(p.land_area)],
    p.bedrooms != null && [BedDouble, t('property.bedrooms'), p.bedrooms],
    p.bathrooms != null && [Bath, t('property.bathrooms'), p.bathrooms],
    p.floor != null && [Layers, t('property.floor'), p.floor === 0 ? t('property.groundFloor') : p.floor],
    p.year_built && [CalendarDays, t('property.built'), p.year_built],
    [Car, t('property.parking'), p.parking_spaces ? t('property.parkingSpaces', { count: p.parking_spaces }) : t('common.none')],
    [Sofa, t('property.furnished'), p.is_furnished ? t('common.yes') : t('common.no')],
  ].filter(Boolean)

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: localized(p.title), url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success(t('property.linkCopied'))
      }
    } catch { /* user cancelled */ }
  }

  return (
    <div className="pb-24 lg:pb-0">
      <div className="container-page pt-6">
        <nav className="flex items-center gap-1.5 text-sm text-slate-500" aria-label={t('property.breadcrumb')}>
          <Link to="/search" className="flex items-center gap-1 hover:text-navy-900"><ArrowLeft className="size-4 rtl:-scale-x-100" /> {t('property.search')}</Link>
          <ChevronRight className="size-3.5 rtl:-scale-x-100" />
          <Link to={`/search?city=${p.city?.slug}`} className="hover:text-navy-900">{cityName(p.city)}</Link>
          <ChevronRight className="size-3.5 rtl:-scale-x-100" />
          <span className="truncate text-navy-800">{p.reference}</span>
        </nav>

        {p.moderation_status && p.moderation_status !== 'approved' && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>{t('property.previewOnly')}</strong> {t('property.previewStatus')} <StatusBadge status={p.moderation_status} />. {t('property.previewHidden')}
            {p.rejection_reason && <span className="mt-1 block">{t('property.reason', { reason: localized(p.rejection_reason) })}</span>}
          </div>
        )}

        <div className="mt-5"><ImageGallery images={p.images} title={localized(p.title)} /></div>
      </div>

      <div className="container-page mt-8 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
        <div className="min-w-0">
          {/* Header */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="navy">{isSale ? t('property.forSale') : t('property.forRent')}</Badge>
            <Badge>{typeLabel(p.property_type)}</Badge>
            {p.status !== 'available' && <StatusBadge status={p.status} />}
            {p.is_featured && <Badge tone="amber">{t('property.featured')}</Badge>}
          </div>
          <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl rtl:text-right" dir="auto">{localized(p.title)}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-slate-500"><MapPin className="size-4" /> {[localized(p.neighborhood), cityName(p.city)].filter(Boolean).join(t('units.listSeparator'))}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button onClick={share} className="flex size-10 items-center justify-center rounded-full border border-slate-200 text-navy-800 hover:bg-slate-50" aria-label={t('property.share')}><Share2 className="size-[18px]" /></button>
              <FavoriteButton id={p.id} className="size-10 border border-slate-200 shadow-none" />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="text-3xl font-extrabold tracking-tight text-navy-900">{formatPrice(p.price, p.currency, p.rent_period)}</p>
            {p.price_per_sqm && <p className="text-sm text-slate-500">{formatNumber(p.price_per_sqm)} {currencyLabel(p.currency)}/{t('units.sqm')}</p>}
          </div>

          {/* Key facts */}
          <div className="mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 sm:grid-cols-4 [&>div]:-mb-px [&>div]:-me-px [&>div]:border-b [&>div]:border-e [&>div]:border-slate-200">
            {facts.map(([Icon, label, value]) => (
              <div key={label} className="bg-white p-4">
                <Icon className="size-5 text-slate-400" />
                <p className="mt-2 text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
                <p className="font-semibold text-navy-900">{value}</p>
              </div>
            ))}
          </div>

          <Section title={t('property.about')}>
            <p className="whitespace-pre-line leading-relaxed text-slate-600" dir="auto">{localized(p.description)}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <div><dt className="text-slate-400">{t('property.reference')}</dt><dd className="font-medium text-navy-900">{p.reference}</dd></div>
              <div><dt className="text-slate-400">{t('property.published')}</dt><dd className="font-medium text-navy-900">{formatDate(p.published_at ?? p.created_at)}</dd></div>
              <div><dt className="flex items-center gap-1 text-slate-400"><Eye className="size-3.5" /> {t('property.views')}</dt><dd className="font-medium text-navy-900">{formatNumber(p.views_count)}</dd></div>
            </dl>
          </Section>

          {p.features?.length > 0 && (
            <Section title={t('property.amenities')}>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {p.features.map((f) => {
                  const Icon = featureIcon(f.icon)
                  return (
                    <li key={f.id} className="flex items-center gap-3 text-slate-700">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-slate-50"><Icon className="size-[18px] text-navy-700" /></span>
                      {featureName(f)}
                    </li>
                  )
                })}
              </ul>
            </Section>
          )}

          <Section title={t('property.location')}>
            <p className="mb-4 text-sm text-slate-500"><bdi>{localized(p.address)}</bdi>. {t('property.addressNote')}</p>
            <div className="h-80 overflow-hidden rounded-2xl border border-slate-200">
              <PropertyMap single markers={[{ id: p.id, slug: p.slug, lat: p.latitude, lng: p.longitude, price: p.price, currency: p.currency }]} activeId={p.id} />
            </div>
          </Section>

          {isSale && <div className="mt-12"><MortgageCalculator price={p.price} currency={p.currency} /></div>}

          {p.agency && (
            <Section title={t('property.listedBy')}>
              <div className="flex items-start gap-4 rounded-2xl border border-slate-200 p-5">
                {p.agency.logo_url ? <img src={p.agency.logo_url} alt="" className="size-14 rounded-xl object-cover" /> : <Building className="size-14 text-slate-300" />}
                <div>
                  <p className="font-semibold text-navy-900">{p.agency.name}</p>
                  <p className="mt-1 text-sm text-slate-500 rtl:text-right" dir="auto">{localized(p.agency.description)}</p>
                  {p.agency.address && <p className="mt-2 text-xs text-slate-400">{localized(p.agency.address)}</p>}
                </div>
              </div>
            </Section>
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24"><ContactAgent property={p} /></div>
        </aside>
      </div>

      {similar.data?.data?.length > 0 && (
        <section className="container-page mt-20 border-t border-slate-100 pt-14 pb-20">
          <h2 className="text-2xl font-bold tracking-tight text-navy-900">{t('property.similar')}</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {similar.data.data.map((s) => <PropertyCard key={s.id} property={s} />)}
          </div>
        </section>
      )}

      {/* Mobile contact bar */}
      <div className="fixed inset-x-0 bottom-0 z-[900] border-t border-slate-200 bg-white/95 p-3 backdrop-blur lg:hidden">
        <MobileContact property={p} />
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="mt-12">
      <h2 className="mb-5 text-xl font-bold tracking-tight text-navy-900">{title}</h2>
      {children}
    </section>
  )
}

function MobileContact({ property }) {
  const { t } = useTranslation()
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <div>
          <p className="text-lg font-bold text-navy-900">{formatPrice(property.price, property.currency, property.rent_period)}</p>
          <p className="text-xs text-slate-500">{property.agent?.name}</p>
        </div>
        <span className="rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white">{t('property.contactAgent')}</span>
      </summary>
      <div className="mt-3 max-h-[70vh] overflow-y-auto"><ContactAgent property={property} /></div>
    </details>
  )
}
