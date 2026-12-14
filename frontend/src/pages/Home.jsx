import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, Building, Building2, Castle, Home as HomeIcon, MapPin, MessageCircle, Search, ShieldCheck, Store,
} from 'lucide-react'
import { Button, Img, Select } from '@/components/ui'
import PropertyCard, { PropertyCardSkeleton } from '@/components/property/PropertyCard'
import { useFetch } from '@/hooks/useFetch'
import { useCities } from '@/hooks/useLookups'
import { cityName, cn, formatNumber, formatPrice, PROPERTY_TYPES, typeLabel } from '@/lib/format'
import { lookupService, propertyService } from '@/services'

const HERO = 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=2400&q=80'

const CITY_TILES = [
  { slug: 'casablanca', img: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80' },
  { slug: 'marrakech', img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80' },
  { slug: 'rabat', img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80' },
  { slug: 'tangier', img: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80' },
  { slug: 'agadir', img: 'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=1200&q=80' },
]

const TYPE_ICONS = { apartment: Building, villa: HomeIcon, riad: Castle, commercial: Store }

export default function Home() {
  const { t } = useTranslation()
  const featured = useFetch(() => propertyService.search({ featured: 1, per_page: 6 }), [])
  const stats = useFetch(() => lookupService.stats(), [])
  const s = stats.data?.data

  return (
    <>
      <Hero stats={s} />

      {/* Featured listings */}
      <section className="container-page py-20 lg:py-24">
        <SectionHeading eyebrow={t('home.featuredEyebrow')} title={t('home.featuredTitle')} description={t('home.featuredDescription')}
          action={<Button to="/search" variant="secondary">{t('home.viewAll')} <ArrowRight className="size-4 rtl:-scale-x-100" /></Button>} />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.loading && !featured.data
            ? Array.from({ length: 6 }, (_, i) => <PropertyCardSkeleton key={i} />)
            : featured.data?.data.map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      </section>

      {/* Cities */}
      <section className="bg-slate-50 py-20 lg:py-24">
        <div className="container-page">
          <SectionHeading eyebrow={t('home.citiesEyebrow')} title={t('home.citiesTitle')} description={t('home.citiesDescription')} />
          <div className="mt-10 grid auto-rows-[220px] gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CITY_TILES.map((c, i) => (
              <Link key={c.slug} to={`/search?city=${c.slug}`}
                className={cn('group relative overflow-hidden rounded-3xl', i === 0 && 'sm:col-span-2 sm:row-span-2')}>
                <Img src={c.img} alt={cityName(c)} className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <h3 className={cn('font-bold tracking-tight', i === 0 ? 'text-3xl' : 'text-xl')}>{cityName(c)}</h3>
                  <p className="mt-1 text-sm text-white/75">{t(`taglines.${c.slug}`)}</p>
                </div>
                <span className="absolute end-5 top-5 flex size-9 items-center justify-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                  <ArrowRight className="size-4 rtl:-scale-x-100" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Property types */}
      <section className="container-page py-20 lg:py-24">
        <SectionHeading eyebrow={t('home.typesEyebrow')} title={t('home.typesTitle')} />
        <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {PROPERTY_TYPES.map(({ value }) => {
            const Icon = TYPE_ICONS[value]
            return (
              <Link key={value} to={`/search?type=${value}`} className="group card flex flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-lift">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-800 transition group-hover:bg-navy-900 group-hover:text-white">
                  <Icon className="size-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-navy-900">{t(`typesPlural.${value}`)}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm font-medium text-emerald-700">{t('home.browse')} <ArrowRight className="size-3.5 transition rtl:-scale-x-100 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" /></p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Trust */}
      <section className="border-y border-slate-100 bg-white py-20">
        <div className="container-page grid gap-10 md:grid-cols-3">
          {[
            [ShieldCheck, t('home.trustReviewedTitle'), t('home.trustReviewedText')],
            [BadgeCheck, t('home.trustAgenciesTitle'), t('home.trustAgenciesText')],
            [MessageCircle, t('home.trustDirectTitle'), t('home.trustDirectText')],
          ].map(([Icon, title, text]) => (
            <div key={title} className="flex gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50"><Icon className="size-5 text-emerald-600" /></div>
              <div>
                <h3 className="font-semibold text-navy-900">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-20 lg:py-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-navy-900 px-8 py-14 sm:px-14 lg:py-16">
          <div className="absolute -end-24 -top-24 size-80 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="absolute -bottom-32 start-1/3 size-80 rounded-full bg-navy-500/30 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-emerald-400">{t('home.ctaEyebrow')}</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{t('home.ctaTitle')}</h2>
              <p className="mt-4 text-white/70">{t('home.ctaText')}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button to="/register?type=agency" variant="accent" size="lg"><Building2 className="size-4" /> {t('home.ctaAgency')}</Button>
              <Button to="/register?type=owner" variant="secondary" size="lg">{t('home.ctaOwner')}</Button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

function Hero({ stats }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const cities = useCities()
  const [form, setForm] = useState({ transaction: 'sale', city: '', type: '', max_price: '' })

  const submit = (e) => {
    e.preventDefault()
    const params = new URLSearchParams(Object.entries(form).filter(([, v]) => v))
    navigate(`/search?${params}`)
  }

  return (
    <section className="relative flex min-h-[640px] items-center overflow-hidden pt-[72px] lg:min-h-[720px]">
      <img src={HERO} alt="" className="absolute inset-0 size-full object-cover" fetchPriority="high" />
      <div className="absolute inset-0 bg-gradient-to-b from-navy-950/70 via-navy-950/45 to-navy-950/75" />

      <div className="container-page relative py-16">
        <div className="max-w-3xl animate-slide-up">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur">
            <span className="size-1.5 rounded-full bg-emerald-400" /> {stats ? t('home.heroBadgeCount', { count: stats.listings, n: formatNumber(stats.listings) }) : t('home.heroBadge')}
          </p>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {t('home.heroTitle1')}<br className="hidden sm:block" /> {t('home.heroTitle2')}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">{t('home.heroSubtitle')}</p>
        </div>

        <form onSubmit={submit} className="mt-10 max-w-4xl animate-slide-up rounded-3xl bg-white p-2.5 shadow-lift">
          <div className="flex gap-1 px-2 pb-2 pt-1">
            {[['sale', t('nav.buy')], ['rent', t('nav.rent')]].map(([v, l]) => (
              <button key={v} type="button" onClick={() => setForm({ ...form, transaction: v, max_price: '' })}
                className={cn('rounded-lg px-4 py-1.5 text-sm font-semibold transition', form.transaction === v ? 'bg-navy-900 text-white' : 'text-slate-500 hover:text-navy-900')}>
                {l}
              </button>
            ))}
          </div>
          <div className="grid gap-2 md:grid-cols-[1.3fr_1fr_1fr_auto]">
            <Select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} icon={MapPin} className="h-12 border-slate-100 bg-slate-50" aria-label={t('filters.city')}>
              <option value="">{t('home.anyCity')}</option>
              {cities.map((c) => <option key={c.slug} value={c.slug}>{cityName(c)}</option>)}
            </Select>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="h-12 border-slate-100 bg-slate-50" aria-label={t('filters.propertyType')}>
              <option value="">{t('home.anyType')}</option>
              {PROPERTY_TYPES.map(({ value }) => <option key={value} value={value}>{typeLabel(value)}</option>)}
            </Select>
            <Select value={form.max_price} onChange={(e) => setForm({ ...form, max_price: e.target.value })} className="h-12 border-slate-100 bg-slate-50" aria-label={t('home.budget')}>
              <option value="">{t('home.anyBudget')}</option>
              {(form.transaction === 'rent' ? [5000, 10000, 20000, 40000] : [1000000, 2000000, 5000000, 10000000]).map((p) => (
                <option key={p} value={p}>{t('common.upTo', { price: formatPrice(p) })}</option>
              ))}
            </Select>
            <Button type="submit" size="lg" className="h-12 px-7"><Search className="size-4" /> {t('home.search')}</Button>
          </div>
        </form>

        {stats && (
          <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4 text-white">
            {[[t('home.statProperties'), stats.listings], [t('home.statCities'), stats.cities], [t('home.statAgencies'), stats.agencies]].map(([label, v]) => (
              <div key={label}>
                <dt className="text-xs font-medium uppercase tracking-wider text-white/60">{label}</dt>
                <dd className="text-2xl font-bold">{formatNumber(v)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
      <div className="max-w-2xl">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">{eyebrow}</p>}
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">{title}</h2>
        {description && <p className="mt-3 text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}
