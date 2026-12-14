import { useTranslation } from 'react-i18next'
import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2, UploadCloud } from 'lucide-react'
import { cn } from '@/lib/format'

const MAX_FILES = 20
const MAX_SIZE = 8 * 1024 * 1024
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Photo manager for the listing form.
 *  - `images`: already-uploaded images from the API
 *  - `pending`: File objects selected but not yet uploaded (new listings)
 */
export default function ImageManager({ images = [], pending = [], onAddFiles, onRemovePending, onDelete, onCover, onMove, uploading, progress }) {
  const { t } = useTranslation()
  const input = useRef(null)
  const [drag, setDrag] = useState(false)
  const [error, setError] = useState(null)
  const total = images.length + pending.length

  const accept = (fileList) => {
    setError(null)
    const files = [...fileList]
    const bad = files.find((f) => !ACCEPT.includes(f.type) || f.size > MAX_SIZE)
    if (bad) return setError(['images.badType', { name: bad.name }])
    if (total + files.length > MAX_FILES) return setError(['images.tooMany', { left: MAX_FILES - total, max: MAX_FILES }])
    onAddFiles(files)
  }

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); accept(e.dataTransfer.files) }}
        onClick={() => input.current?.click()}
        className={cn('flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition',
          drag ? 'border-emerald-500 bg-emerald-50/60' : 'border-slate-200 bg-slate-50/50 hover:border-navy-300')}
      >
        <div className="flex size-12 items-center justify-center rounded-2xl bg-white shadow-card"><UploadCloud className="size-6 text-navy-600" /></div>
        <p className="mt-4 font-semibold text-navy-900">{t('images.drop')} <span className="text-emerald-700 underline underline-offset-2">{t('images.browse')}</span></p>
        <p className="mt-1 text-xs text-slate-500">{t('images.rules')} · <bdi dir="ltr">{total}/{MAX_FILES}</bdi></p>
        <input ref={input} type="file" multiple accept={ACCEPT.join(',')} className="hidden" onChange={(e) => { accept(e.target.files); e.target.value = '' }} />
      </div>
      {error && <p className="mt-2 text-sm font-medium text-rose-600">{t(...error)}</p>}
      {uploading && (
        <div className="mt-3">
          <div className="flex justify-between text-xs font-medium text-slate-500"><span>{t('images.uploading')}</span><span>{progress}%</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} /></div>
        </div>
      )}

      {total > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
              <img src={img.thumb} alt="" className="size-full object-cover" />
              {img.is_cover && <span className="absolute start-2 top-2 rounded-full bg-navy-900 px-2 py-0.5 text-[11px] font-semibold text-white">{t('images.cover')}</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                <div className="flex gap-1">
                  <IconBtn label={t('images.moveEarlier')} disabled={i === 0} onClick={() => onMove(i, -1)}><ArrowLeft className="size-3.5 rtl:-scale-x-100" /></IconBtn>
                  <IconBtn label={t('images.moveLater')} disabled={i === images.length - 1} onClick={() => onMove(i, 1)}><ArrowRight className="size-3.5 rtl:-scale-x-100" /></IconBtn>
                </div>
                <div className="flex gap-1">
                  {!img.is_cover && <IconBtn label={t('images.setCover')} onClick={() => onCover(img.id)}><Star className="size-3.5" /></IconBtn>}
                  <IconBtn label={t('common.delete')} danger onClick={() => onDelete(img.id)}><Trash2 className="size-3.5" /></IconBtn>
                </div>
              </div>
            </li>
          ))}
          {pending.map((file, i) => (
            <li key={`${file.name}-${i}`} className="relative aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-dashed ring-emerald-300">
              <img src={URL.createObjectURL(file)} alt="" className="size-full object-cover opacity-80" />
              <span className="absolute start-2 top-2 flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white"><ImagePlus className="size-3" /> {t('images.toUpload')}</span>
              <button type="button" onClick={() => onRemovePending(i)} className="absolute end-2 top-2 rounded-full bg-white/90 p-1.5 text-rose-600 shadow" aria-label={t('images.remove')}><Trash2 className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function IconBtn({ label, danger, children, ...props }) {
  return (
    <button type="button" title={label} aria-label={label} {...props}
      className={cn('rounded-lg bg-white/90 p-1.5 shadow transition disabled:opacity-30', danger ? 'text-rose-600 hover:bg-rose-50' : 'text-navy-800 hover:bg-white')}>
      {children}
    </button>
  )
}
