import { useTranslation } from 'react-i18next'
import { languageMeta } from '@/i18n'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Eye, Save } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import ImageManager from '@/components/property/ImageManager'
import LocationPicker from '@/components/property/LocationPicker'
import { Button, Checkbox, Field, Input, PageLoader, Segmented, Select, StatusBadge, Textarea } from '@/components/ui'
import { useToast } from '@/context/ToastContext'
import { useCities, useFeatures } from '@/hooks/useLookups'
import { parseApiError } from '@/lib/api'
import { cityName, currencyLabel, featureName, formatDate, formatNumber, PROPERTY_TYPES, typeLabel } from '@/lib/format'
import { dashboardService } from '@/services'
import { localized } from '@/lib/localize'
import { validatePrice } from '@/lib/validation'

const EMPTY = {
  transaction_type: 'sale', property_type: 'apartment', title: '', description: '', price: '', currency: 'MAD', rent_period: 'month',
  surface_area: '', land_area: '', bedrooms: '', bathrooms: '', floor: '', year_built: '', parking_spaces: '0', is_furnished: false,
  city_id: '', neighborhood: '', address: '', latitude: '', longitude: '', status: 'available', features: [],
}

const TEXT_FIELDS = ['title', 'description', 'neighborhood', 'address']

const FEATURE_GROUPS = { outdoor: 'listingForm.groupOutdoor', view: 'listingForm.groupView', building: 'listingForm.groupBuilding', security: 'listingForm.groupSecurity', comfort: 'listingForm.groupComfort' }

export default function ListingForm() {
  const { t, i18n } = useTranslation()
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const cities = useCities()
  const features = useFeatures()

  const [form, setForm] = useState(EMPTY)
  const [listing, setListing] = useState(null)
  // Language of the text in the inputs: fixed when a listing is loaded, so switching the UI
  // language mid-edit can't save French text as the Arabic version.
  const [loadedLocale, setLoadedLocale] = useState(null)
  const contentLocale = loadedLocale ?? i18n.resolvedLanguage
  const [images, setImages] = useState([])
  const [pending, setPending] = useState([])
  const [errors, setErrors] = useState({})
  const [priceTouched, setPriceTouched] = useState(false)
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [upload, setUpload] = useState({ active: false, progress: 0 })

  useEffect(() => {
    if (!isEdit) return
    dashboardService.listing(id).then(({ data }) => {
      setListing(data)
      setImages(data.images ?? [])
      const locale = i18n.resolvedLanguage
      setLoadedLocale(locale)
      setForm({
        ...EMPTY,
        ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, data[k] ?? EMPTY[k]])),
        ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, localized(data[k], locale)])),
        city_id: data.city?.id ?? '',
        rent_period: data.rent_period ?? 'month',
        features: (data.features ?? []).map((f) => f.id),
      })
    }).catch(() => {
      toast.error(t('listingForm.notFound'))
      navigate('/dashboard/listings')
    }).finally(() => setLoading(false))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))
  const hasPlot = ['villa', 'riad'].includes(form.property_type)
  const isRent = form.transaction_type === 'rent'
  const city = cities.find((c) => String(c.id) === String(form.city_id))
  const cityCenter = useMemo(() => (city ? [city.latitude, city.longitude] : null), [city])
  // Checked as you type; an untouched empty field stays quiet until submit.
  const priceKey = validatePrice(form.price)
  const priceError = priceKey && (priceTouched || form.price !== '') ? t(priceKey) : errors.price

  const payload = () => {
    const out = { ...form, content_locale: contentLocale }
    if (!isRent) delete out.rent_period
    for (const k of ['surface_area', 'land_area', 'bedrooms', 'bathrooms', 'floor', 'year_built']) if (out[k] === '') out[k] = null
    return out
  }

  const uploadFiles = async (listingId, files) => {
    if (!files.length) return []
    setUpload({ active: true, progress: 0 })
    try {
      const res = await dashboardService.uploadImages(listingId, files, (progress) => setUpload({ active: true, progress }))
      return res.data
    } finally {
      setUpload({ active: false, progress: 0 })
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setPriceTouched(true)
    if (priceKey) {
      const input = e.currentTarget.elements.namedItem('price')
      input.focus()
      toast.error(t('listingForm.fixFields'))
      return
    }
    setSaving(true)
    setErrors({})
    try {
      if (isEdit) {
        const { data } = await dashboardService.update(id, payload())
        setListing(data)
        toast.success(data.moderation_status === 'pending' && listing?.moderation_status === 'approved'
          ? t('listingForm.savedForReview') : t('listingForm.saved'))
      } else {
        const { data } = await dashboardService.create(payload())
        if (pending.length) await uploadFiles(data.id, pending)
        toast.success(t('listingForm.submitted'))
        navigate(`/dashboard/listings/${data.id}/edit`, { replace: true })
      }
    } catch (err) {
      const { errors, message } = parseApiError(err)
      setErrors(errors)
      toast.error(Object.keys(errors).length ? t('listingForm.fixFields') : message)
      document.querySelector('.field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } finally {
      setSaving(false)
    }
  }

  // Image actions (edit mode hits the API immediately)
  const addFiles = async (files) => {
    if (!isEdit) return setPending((p) => [...p, ...files])
    try {
      const created = await uploadFiles(id, files)
      setImages((imgs) => [...imgs, ...created])
      toast.success(t('listingForm.uploaded', { count: created.length }))
    } catch (err) {
      toast.error(parseApiError(err).message)
    }
  }
  const move = async (index, dir) => {
    const next = [...images]
    ;[next[index], next[index + dir]] = [next[index + dir], next[index]]
    setImages(next)
    await dashboardService.reorderImages(id, next.map((i) => i.id)).catch(() => toast.error(t('listingForm.reorderError')))
  }
  const setCover = async (imageId) => {
    const { data } = await dashboardService.setCover(id, imageId)
    setImages(data)
  }
  const deleteImage = async (imageId) => {
    const prev = images
    setImages((imgs) => {
      const rest = imgs.filter((i) => i.id !== imageId)
      if (imgs.find((i) => i.id === imageId)?.is_cover && rest[0]) rest[0] = { ...rest[0], is_cover: true }
      return rest
    })
    try {
      await dashboardService.deleteImage(id, imageId)
    } catch {
      setImages(prev)
      toast.error(t('listingForm.deletePhotoError'))
    }
  }

  if (loading) return <PageLoader />

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        title={isEdit ? t('listingForm.editTitle') : t('listingForm.newTitle')}
        description={isEdit ? t('listingForm.editDescription', { ref: listing?.reference, date: formatDate(listing?.updated_at) }) : t('listingForm.newDescription')}
        actions={<>
          <Button variant="ghost" to="/dashboard/listings"><ArrowLeft className="size-4 rtl:-scale-x-100" /> {t('common.back')}</Button>
          {isEdit && <Button variant="secondary" to={`/properties/${listing?.slug}`}><Eye className="size-4" /> {t('common.preview')}</Button>}
          <Button type="submit" loading={saving}><Save className="size-4" /> {isEdit ? t('listingForm.save') : t('listingForm.submit')}</Button>
        </>}
      />

      {listing?.moderation_status === 'rejected' && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <AlertTriangle className="size-5 shrink-0" />
          <div><p className="font-semibold">{t('listingForm.rejectedTitle')}</p><p className="mt-0.5">{localized(listing.rejection_reason)}</p><p className="mt-1 text-rose-700">{t('listingForm.rejectedHint')}</p></div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card title={t('listingForm.basics')} description={t('listingForm.contentLanguage', { language: languageMeta(contentLocale).label })}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t('listingForm.transaction')}>
                <Segmented className="w-full" value={form.transaction_type} onChange={set('transaction_type')} options={[{ value: 'sale', label: t('property.forSale') }, { value: 'rent', label: t('property.forRent') }]} />
              </Field>
              <Field label={t('listingForm.propertyType')} error={errors.property_type}>
                <Select value={form.property_type} onChange={set('property_type')}>
                  {PROPERTY_TYPES.map(({ value }) => <option key={value} value={value}>{typeLabel(value)}</option>)}
                </Select>
              </Field>
            </div>
            <Field label={t('listingForm.title')} error={errors.title} hint={t('listingForm.titleHint')} required className="mt-5">
              <Input value={form.title} onChange={set('title')} error={errors.title} placeholder={t('listingForm.titlePlaceholder')} maxLength={160} />
            </Field>
            <Field label={t('listingForm.description')} error={errors.description} hint={t('listingForm.descriptionHint', { n: form.description.length })} required className="mt-5">
              <Textarea rows={7} value={form.description} onChange={set('description')} error={errors.description} placeholder={t('listingForm.descriptionPlaceholder')} />
            </Field>
          </Card>

          <Card title={t('listingForm.priceSection')}>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label={t('listingForm.price')} error={priceError} required className="sm:col-span-2">
                <Input type="number" name="price" min="1" step="any" inputMode="decimal" suffix={currencyLabel('MAD')} value={form.price}
                  onChange={(e) => { set('price')(e); setErrors((c) => ({ ...c, price: undefined })) }}
                  onBlur={() => setPriceTouched(true)} error={priceError} />
              </Field>
              {isRent && (
                <Field label={t('listingForm.per')} error={errors.rent_period}>
                  <Select value={form.rent_period} onChange={set('rent_period')}>
                    <option value="month">{t('listingForm.month')}</option><option value="week">{t('listingForm.week')}</option><option value="day">{t('listingForm.night')}</option>
                  </Select>
                </Field>
              )}
            </div>
          </Card>

          <Card title={t('listingForm.details')}>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label={t('listingForm.livingArea')} error={errors.surface_area} required><Input type="number" min="0" suffix={t('units.sqm')} value={form.surface_area} onChange={set('surface_area')} error={errors.surface_area} /></Field>
              {hasPlot && <Field label={t('listingForm.landArea')} error={errors.land_area}><Input type="number" min="0" suffix={t('units.sqm')} value={form.land_area} onChange={set('land_area')} error={errors.land_area} /></Field>}
                <Field label={t('listingForm.bedrooms')} error={errors.bedrooms}><Input type="number" min="0" value={form.bedrooms} onChange={set('bedrooms')} /></Field>
                <Field label={t('listingForm.bathrooms')} error={errors.bathrooms}><Input type="number" min="0" value={form.bathrooms} onChange={set('bathrooms')} /></Field>
                <Field label={t('listingForm.floor')} error={errors.floor}><Input type="number" value={form.floor} onChange={set('floor')} /></Field>
                <Field label={t('listingForm.yearBuilt')} error={errors.year_built}><Input type="number" min="1500" value={form.year_built} onChange={set('year_built')} /></Field>
                <Field label={t('listingForm.parking')}><Input type="number" min="0" value={form.parking_spaces} onChange={set('parking_spaces')} /></Field>
            </div>
            <Checkbox className="mt-5" label={t('listingForm.furnished')} checked={!!form.is_furnished} onChange={set('is_furnished')} />
          </Card>

          <Card title={t('listingForm.location')}>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label={t('listingForm.city')} error={errors.city_id} required>
                <Select value={form.city_id} onChange={set('city_id')} error={errors.city_id}>
                  <option value="">{t('listingForm.selectCity')}</option>
                  {cities.map((c) => <option key={c.id} value={c.id}>{cityName(c)}</option>)}
                </Select>
              </Field>
              <Field label={t('listingForm.neighbourhood')} error={errors.neighborhood}><Input value={form.neighborhood} onChange={set('neighborhood')} placeholder={t('listingForm.neighbourhoodPlaceholder')} /></Field>
              <Field label={t('listingForm.address')} error={errors.address} hint={t('listingForm.addressHint')}><Input value={form.address} onChange={set('address')} /></Field>
            </div>
            <div className="mt-5">
              <p className="label">{t('listingForm.pin')} <span className="text-rose-500">*</span></p>
              <div className={`h-72 overflow-hidden rounded-2xl border ${errors.latitude ? 'border-rose-300' : 'border-slate-200'}`}>
                <LocationPicker lat={form.latitude} lng={form.longitude} center={cityCenter}
                  onChange={(lat, lng) => setForm((f) => ({ ...f, latitude: lat.toFixed(7), longitude: lng.toFixed(7) }))} />
              </div>
              <p className={`mt-1.5 text-xs ${errors.latitude ? 'font-medium text-rose-600' : 'text-slate-500'}`}>
                {!errors.latitude && form.latitude ? t('listingForm.pinAdjust', { coords: `\u2066${Number(form.latitude).toFixed(5)}, ${Number(form.longitude).toFixed(5)}\u2069` }) : t('listingForm.pinHint')}
              </p>
            </div>
          </Card>

          <Card title={t('listingForm.amenities')}>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(FEATURE_GROUPS).map(([cat, label]) => (
                <div key={cat}>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{t(label)}</p>
                  <div className="space-y-2.5">
                    {features.filter((f) => f.category === cat).map((f) => (
                      <Checkbox key={f.id} label={featureName(f)} checked={form.features.includes(f.id)}
                        onChange={(e) => setForm((s) => ({ ...s, features: e.target.checked ? [...s.features, f.id] : s.features.filter((x) => x !== f.id) }))} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title={t('listingForm.photos')} description={t('listingForm.photosHint')}>
            <ImageManager images={images} pending={pending}
              onAddFiles={addFiles}
              onRemovePending={(i) => setPending((p) => p.filter((_, k) => k !== i))}
              onDelete={deleteImage} onCover={setCover} onMove={move}
              uploading={upload.active} progress={upload.progress} />
          </Card>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-10 xl:self-start">
          <Card title={t('listingForm.publication')}>
            {listing ? (
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">{t('listingForm.review')}</dt><dd><StatusBadge status={listing.moderation_status} /></dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">{t('listingForm.reference')}</dt><dd className="font-medium">{listing.reference}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">{t('listingForm.views')}</dt><dd className="font-medium">{formatNumber(listing.views_count)}</dd></div>
              </dl>
            ) : <p className="text-sm text-slate-500">{t('listingForm.pendingNote')}</p>}
            <Field label={t('listingForm.availability')} className="mt-5">
              <Select value={form.status} onChange={set('status')}>
                <option value="available">{t('status.available')}</option><option value="sold">{t('status.sold')}</option><option value="rented">{t('status.rented')}</option>
              </Select>
            </Field>
            <Button type="submit" className="mt-5 w-full" loading={saving}><Save className="size-4" /> {isEdit ? t('listingForm.save') : t('listingForm.submit')}</Button>
          </Card>

          {listing?.moderation_logs?.length > 0 && (
            <Card title={t('listingForm.history')}>
              <ol className="relative space-y-4 border-s border-slate-200 ps-5">
                {listing.moderation_logs.map((log) => (
                  <li key={log.id} className="text-sm">
                    <span className="absolute -start-[5px] mt-1.5 size-2.5 rounded-full bg-navy-300 ring-4 ring-white" />
                    <p className="font-semibold text-navy-900">{t(`moderationLog.${log.action}`, { defaultValue: log.label })}</p>
                    <p className="text-xs text-slate-500">{log.actor?.name} · {formatDate(log.created_at)}</p>
                    {log.note && <p className="mt-1 text-xs text-slate-600 rtl:text-right" dir="auto">{localized(log.note)}</p>}
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </aside>
      </div>
    </form>
  )
}

function Card({ title, description, children }) {
  return (
    <section className="card p-6">
      <h2 className="font-semibold text-navy-900">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}
