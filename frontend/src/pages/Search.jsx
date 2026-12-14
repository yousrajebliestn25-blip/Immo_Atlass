import { useTranslation } from 'react-i18next'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { List, Map as MapIcon, SearchX } from 'lucide-react'
import SearchFilters from '@/components/property/SearchFilters'
import PropertyCard, { PropertyCardSkeleton } from '@/components/property/PropertyCard'
import PropertyMap from '@/components/property/PropertyMap'
import { Button, Checkbox, EmptyState, Pagination } from '@/components/ui'
import { useFetch } from '@/hooks/useFetch'
import { cn } from '@/lib/format'
import { propertyService } from '@/services'

/**
 * Split list/map search. All filters live in the URL so results are shareable
 * and the back button works. The same filter object drives both requests.
 */
export default function Search() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => Object.fromEntries(params.entries()), [params])
  const [hoverId, setHoverId] = useState(null)
  const [mobileView, setMobileView] = useState('list')
  const [searchOnMove, setSearchOnMove] = useState(true)

  const key = params.toString()
  const { bbox, page, sort, ...mapFilters } = filters
  const mapKey = new URLSearchParams(mapFilters).toString()

  const results = useFetch((signal) => propertyService.search({ per_page: 12, ...filters }, signal), [key])
  // Map markers ignore pagination/sort/bbox so the map does not "chase" itself.
  const markers = useFetch((signal) => propertyService.map(mapFilters, signal), [mapKey])

  const update = useCallback(
    (next) => {
      const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== null && v !== ''))
      setParams(clean)
    },
    [setParams],
  )

  const onBoundsChange = useCallback(
    (b) => {
      if (!searchOnMove) return
      setParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('bbox', b)
        next.delete('page')
        return next
      }, { replace: true })
    },
    [searchOnMove, setParams],
  )

  const items = results.data?.data ?? []
  const meta = results.data?.meta

  return (
    <div className="flex h-[calc(100dvh-64px)] flex-col lg:h-[calc(100dvh-72px)]">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1800px] px-4 py-4 sm:px-6">
          <SearchFilters filters={filters} onChange={update} total={meta?.total} />
        </div>
      </div>

      <div className="relative mx-auto flex w-full max-w-[1800px] flex-1 overflow-hidden">
        {/* Results list */}
        <section className={cn('flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:max-w-[min(60%,980px)]', mobileView === 'map' && 'hidden lg:block')}>
          {bbox && (
            <div className="mb-4 flex items-center justify-between rounded-xl bg-navy-50 px-4 py-2.5 text-sm text-navy-800">
              <span>{t('search.inArea')}</span>
              <button onClick={() => update({ ...filters, bbox: undefined, page: undefined })} className="font-semibold underline-offset-2 hover:underline">{t('search.resetArea')}</button>
            </div>
          )}

          {results.error ? (
            <EmptyState icon={SearchX} title={t('search.errorTitle')} description={t('search.errorText')} action={<Button onClick={results.reload}>{t('common.retry')}</Button>} />
          ) : !results.loading && items.length === 0 ? (
            <EmptyState icon={SearchX} title={t('search.emptyTitle')} description={t('search.emptyText')}
              action={<Button variant="secondary" onClick={() => update({})}>{t('search.clearFilters')}</Button>} />
          ) : (
            <div className={cn('grid gap-5 sm:grid-cols-2 transition-opacity', results.loading && results.data && 'opacity-60')}>
              {results.loading && !results.data
                ? Array.from({ length: 6 }, (_, i) => <PropertyCardSkeleton key={i} />)
                : items.map((p) => <PropertyCard key={p.id} property={p} active={hoverId === p.id} onHover={setHoverId} />)}
            </div>
          )}

          <Pagination meta={meta} className="mt-10 pb-4" onChange={(p) => {
            update({ ...filters, page: String(p) })
            document.querySelector('section.overflow-y-auto')?.scrollTo({ top: 0, behavior: 'smooth' })
          }} />
        </section>

        {/* Map */}
        <section className={cn('relative flex-1 border-s border-slate-200', mobileView === 'list' && 'hidden lg:block')}>
          <PropertyMap
            markers={markers.data?.data ?? []}
            activeId={hoverId}
            onMarkerHover={setHoverId}
            onBoundsChange={onBoundsChange}
          />
          <div className="absolute left-1/2 top-4 z-[500] -translate-x-1/2 rounded-full bg-white px-4 py-2 shadow-lift">
            <Checkbox label={t('search.searchOnMove')} checked={searchOnMove} onChange={(e) => setSearchOnMove(e.target.checked)} className="text-xs font-semibold" />
          </div>
        </section>

        {/* Mobile list/map toggle */}
        <button onClick={() => setMobileView((v) => (v === 'list' ? 'map' : 'list'))}
          className="fixed bottom-6 left-1/2 z-[900] flex -translate-x-1/2 items-center gap-2 rounded-full bg-navy-900 px-5 py-3 text-sm font-semibold text-white shadow-lift lg:hidden">
          {mobileView === 'list' ? <><MapIcon className="size-4" /> {t('search.map')}</> : <><List className="size-4" /> {t('search.list')}</>}
        </button>
      </div>
    </div>
  )
}
