import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { MapPin, Search, SlidersHorizontal, X } from 'lucide-react'
import { Button, Checkbox, Field, Input, Modal, Segmented, Select } from '@/components/ui'
import { useCities, useFeatures } from '@/hooks/useLookups'
import { cityName, cn, currencyLabel, featureName, formatNumber, PROPERTY_TYPES, typeLabel } from '@/lib/format'

const BED_OPTIONS = [
  { value: '1', label: '1+' }, { value: '2', label: '2+' },
  { value: '3', label: '3+' }, { value: '4', label: '4+' }, { value: '5', label: '5+' },
]
const SORTS = [
  { value: '', label: 'filters.sortRecommended' },
  { value: 'newest', label: 'filters.sortNewest' },
  { value: 'price_asc', label: 'filters.sortPriceAsc' },
  { value: 'price_desc', label: 'filters.sortPriceDesc' },
  { value: 'area_desc', label: 'filters.sortArea' },
  { value: 'popular', label: 'filters.sortPopular' },
]

const PRICE_PRESETS = {
  sale: [500000, 1000000, 2000000, 3000000, 5000000, 8000000, 12000000],
  rent: [3000, 5000, 8000, 12000, 20000, 35000, 50000],
}

/** Compact filter bar shown above results + full "More filters" modal. */
export default function SearchFilters({ filters, onChange, total }) {
  const { t } = useTranslation()
  const cities = useCities()
  const features = useFeatures()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(filters)
  const [q, setQ] = useState(filters.q ?? '')

  useEffect(() => setDraft(filters), [filters, open])
  useEffect(() => setQ(filters.q ?? ''), [filters.q])

  const set = (patch) => onChange({ ...filters, ...patch, page: undefined })
  const bedOptions = [{ value: '', label: t('common.any') }, ...BED_OPTIONS]
  const transactionOptions = [{ value: '', label: t('common.all') }, { value: 'sale', label: t('nav.buy') }, { value: 'rent', label: t('nav.rent') }]
  const types = filters.type ? String(filters.type).split(',') : []
  const presets = PRICE_PRESETS[filters.transaction || 'sale']

  const advancedCount = ['min_area', 'max_area', 'bathrooms', 'furnished', 'features'].filter((k) => filters[k]).length

  const toggleType = (value) => {
    const next = types.includes(value) ? types.filter((v) => v !== value) : [...types, value]
    set({ type: next.join(',') || undefined })
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          set({ q: q || undefined })
        }}
        className="flex flex-col gap-2 lg:flex-row lg:items-center"
      >
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <Input value={q} onChange={(e) => setQ(e.target.value)} icon={Search} placeholder={t('filters.placeholder')} className="h-11" aria-label={t('filters.search')} />
          <Segmented
            value={filters.transaction ?? ''}
            onChange={(v) => set({ transaction: v || undefined, min_price: undefined, max_price: undefined })}
            options={transactionOptions}
            className="shrink-0"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          <Select value={filters.city ?? ''} onChange={(e) => set({ city: e.target.value || undefined, bbox: undefined })} icon={MapPin} className="h-11 min-w-44" aria-label={t('filters.city')}>
            <option value="">{t('filters.allCities')}</option>
            {cities.map((c) => <option key={c.slug} value={c.slug}>{cityName(c)}{c.properties_count != null ? ` (${c.properties_count})` : ''}</option>)}
          </Select>
          <Select value={filters.max_price ?? ''} onChange={(e) => set({ max_price: e.target.value || undefined })} className="h-11 min-w-40" aria-label={t('filters.maxPrice')}>
            <option value="">{t('filters.anyPrice')}</option>
            {presets.map((p) => <option key={p} value={p}>{t('common.upTo', { price: formatNumber(p) })}</option>)}
          </Select>
          <Select value={filters.bedrooms ?? ''} onChange={(e) => set({ bedrooms: e.target.value || undefined })} className="h-11 min-w-32" aria-label={t('filters.bedrooms')}>
            {bedOptions.map((b) => <option key={b.value} value={b.value}>{b.value ? t('filters.beds', { n: b.label }) : t('filters.anyBeds')}</option>)}
          </Select>
          <Button type="button" variant="secondary" onClick={() => setOpen(true)} className="h-11 shrink-0">
            <SlidersHorizontal className="size-4" /> {t('filters.filters')}
            {advancedCount > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-navy-900 text-[11px] text-white">{advancedCount}</span>}
          </Button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {PROPERTY_TYPES.map(({ value }) => (
            <button key={value} type="button" onClick={() => toggleType(value)}
              className={cn('rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition',
                types.includes(value) ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300')}>
              {typeLabel(value)}
            </button>
          ))}
          {Object.keys(filters).some((k) => !['page', 'sort'].includes(k) && filters[k]) && (
            <button type="button" onClick={() => onChange({})} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-slate-500 hover:text-navy-900">
              <X className="size-3.5" /> {t('filters.clearAll')}
            </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          {total != null && <p className="text-sm text-slate-500"><span className="font-semibold text-navy-900">{formatNumber(total)}</span> {t('filters.results', { count: total })}</p>}
          <Select value={filters.sort ?? ''} onChange={(e) => set({ sort: e.target.value || undefined })} className="h-9 py-1.5 text-sm" aria-label={t('filters.sort')}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{t(s.label)}</option>)}
          </Select>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t('filters.allFilters')} size="lg"
        footer={<>
          <Button variant="ghost" onClick={() => setDraft({ q: filters.q, city: filters.city, transaction: filters.transaction })}>{t('filters.reset')}</Button>
          <Button onClick={() => { onChange({ ...draft, page: undefined }); setOpen(false) }}>{t('filters.showResults')}</Button>
        </>}>
        <div className="space-y-7">
          <section>
            <h3 className="mb-3 text-sm font-semibold text-navy-900">{t('filters.transaction')}</h3>
            <Segmented value={draft.transaction ?? ''} onChange={(v) => setDraft({ ...draft, transaction: v || undefined })}
              options={transactionOptions} />
          </section>
          <section className="grid gap-4 sm:grid-cols-2">
            <Field label={t('filters.minPrice')}><Input type="number" min="0" value={draft.min_price ?? ''} onChange={(e) => setDraft({ ...draft, min_price: e.target.value || undefined })} suffix={currencyLabel('MAD')} placeholder="0" /></Field>
            <Field label={t('filters.maxPrice')}><Input type="number" min="0" value={draft.max_price ?? ''} onChange={(e) => setDraft({ ...draft, max_price: e.target.value || undefined })} suffix={currencyLabel('MAD')} placeholder={t('filters.noMax')} /></Field>
            <Field label={t('filters.minArea')}><Input type="number" min="0" value={draft.min_area ?? ''} onChange={(e) => setDraft({ ...draft, min_area: e.target.value || undefined })} suffix={t('units.sqm')} /></Field>
            <Field label={t('filters.maxArea')}><Input type="number" min="0" value={draft.max_area ?? ''} onChange={(e) => setDraft({ ...draft, max_area: e.target.value || undefined })} suffix={t('units.sqm')} /></Field>
          </section>
          <section className="grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-semibold text-navy-900">{t('filters.bedrooms')}</h3>
              <Segmented size="sm" value={draft.bedrooms ?? ''} onChange={(v) => setDraft({ ...draft, bedrooms: v || undefined })} options={bedOptions} />
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold text-navy-900">{t('filters.bathrooms')}</h3>
              <Segmented size="sm" value={draft.bathrooms ?? ''} onChange={(v) => setDraft({ ...draft, bathrooms: v || undefined })} options={bedOptions.slice(0, 5)} />
            </div>
          </section>
          <section>
            <h3 className="mb-3 text-sm font-semibold text-navy-900">{t('filters.amenities')}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Checkbox label={t('filters.furnished')} checked={!!draft.furnished} onChange={(e) => setDraft({ ...draft, furnished: e.target.checked ? 'true' : undefined })} />
              {features.map((f) => {
                const selected = draft.features ? String(draft.features).split(',') : []
                return (
                  <Checkbox key={f.slug} label={featureName(f)} checked={selected.includes(f.slug)}
                    onChange={(e) => {
                      const next = e.target.checked ? [...selected, f.slug] : selected.filter((s) => s !== f.slug)
                      setDraft({ ...draft, features: next.join(',') || undefined })
                    }} />
                )
              })}
            </div>
          </section>
        </div>
      </Modal>
    </div>
  )
}
