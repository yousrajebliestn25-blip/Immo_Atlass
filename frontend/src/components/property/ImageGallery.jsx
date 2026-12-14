import { useTranslation } from 'react-i18next'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Grid2x2, X } from 'lucide-react'
import { Img } from '@/components/ui'

export default function ImageGallery({ images = [], title }) {
  const { t, i18n } = useTranslation()
  const forward = i18n.dir() === 'rtl' ? -1 : 1 // arrow keys follow the visual order
  const [index, setIndex] = useState(null)
  const open = index !== null
  const count = images.length

  const go = useCallback((dir) => setIndex((i) => (i + dir + count) % count), [count])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setIndex(null)
      if (e.key === 'ArrowRight') go(forward)
      if (e.key === 'ArrowLeft') go(-forward)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, go, forward])

  if (!count) return <div className="aspect-[16/9] rounded-3xl bg-slate-100" />

  const [first, ...rest] = images

  return (
    <>
      {/* Mobile: swipeable strip */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 scrollbar-none sm:hidden">
        {images.map((img, i) => (
          <button key={img.id} onClick={() => setIndex(i)} className="aspect-[4/3] w-[88%] shrink-0 snap-center overflow-hidden rounded-2xl">
            <Img src={img.md} alt={`${title} — ${i + 1}`} className="size-full object-cover" />
          </button>
        ))}
      </div>

      {/* Desktop: mosaic */}
      <div className="relative hidden h-[460px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl sm:grid lg:h-[520px]">
        <button onClick={() => setIndex(0)} className="group col-span-2 row-span-2 overflow-hidden">
          <Img src={first.url} alt={title} className="size-full object-cover transition duration-500 group-hover:scale-[1.02]" />
        </button>
        {rest.slice(0, 4).map((img, i) => (
          <button key={img.id} onClick={() => setIndex(i + 1)} className="group overflow-hidden">
            <Img src={img.md} alt={`${title} — ${i + 2}`} className="size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
          </button>
        ))}
        <button onClick={() => setIndex(0)} className="absolute bottom-4 end-4 flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-navy-900 shadow-lift hover:bg-slate-50">
          <Grid2x2 className="size-4" /> {t('gallery.showAll', { count })}
        </button>
      </div>

      {open && createPortal(
        <div className="fixed inset-0 z-[1600] flex animate-fade-in flex-col bg-navy-950/95" role="dialog" aria-modal="true" aria-label={t('gallery.label')}>
          <div className="flex items-center justify-between px-4 py-4 text-white sm:px-8">
            <p className="text-sm font-medium text-white/70"><bdi dir="ltr">{index + 1} / {count}</bdi></p>
            <button onClick={() => setIndex(null)} className="rounded-full p-2 hover:bg-white/10" aria-label={t('gallery.close')}><X className="size-6" /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4 pb-4 sm:px-20">
            <img src={images[index].url} alt={`${title} — ${index + 1}`} className="max-h-full max-w-full rounded-xl object-contain" />
            {count > 1 && <>
              <button onClick={() => go(-1)} className="absolute start-2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 sm:start-6" aria-label={t('gallery.previous')}><ChevronLeft className="size-6 rtl:-scale-x-100" /></button>
              <button onClick={() => go(1)} className="absolute end-2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 sm:end-6" aria-label={t('gallery.next')}><ChevronRight className="size-6 rtl:-scale-x-100" /></button>
            </>}
          </div>
          <div className="flex justify-center gap-2 overflow-x-auto px-4 pb-6 scrollbar-none">
            {images.map((img, i) => (
              <button key={img.id} onClick={() => setIndex(i)} className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg transition ${i === index ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-90'}`}>
                <img src={img.thumb} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
