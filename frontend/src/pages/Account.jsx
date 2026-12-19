import { useTranslation } from 'react-i18next'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Camera, Lock, Mail, MapPin, Phone, Save, User } from 'lucide-react'
import { Avatar, Button, Field, Input, Select } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useCities } from '@/hooks/useLookups'
import { parseApiError } from '@/lib/api'
import { cityName } from '@/lib/format'
import { AVATAR_TYPES, normalizePhone, validateAvatar, validateProfile } from '@/lib/validation'

const NO_PASSWORD = { current_password: '', password: '', password_confirmation: '' }

const fromUser = (user) => ({
  name: user.name ?? '',
  phone: user.phone ?? '',
  address: user.address ?? '',
  city_id: user.city_id ?? '',
  ...NO_PASSWORD,
})

/** "My account": every signed-in user (client, agency, owner, admin) edits their own details here. */
export default function Account() {
  const { t } = useTranslation()
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const cities = useCities()
  const [form, setForm] = useState(() => fromUser(user))
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [photo, setPhoto] = useState(null) // { file, url } chosen but not yet saved
  const [photoError, setPhotoError] = useState(null) // translation key or server message
  const fileInput = useRef(null)

  // Frees the preview's memory when it is replaced, saved or the page is left.
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo])

  const choosePhoto = (e) => {
    const file = e.target.files[0]
    e.target.value = '' // lets the same file be picked again
    if (!file) return
    const error = validateAvatar(file)
    setPhotoError(error)
    setPhoto(error ? null : { file, url: URL.createObjectURL(file) })
  }

  // Client errors are kept as translation keys, so they follow a language switch.
  const clientErrors = useMemo(() => validateProfile(form), [form])

  const field = (k) => ({
    name: k,
    value: form[k],
    onChange: (e) => {
      setForm((f) => ({ ...f, [k]: e.target.value }))
      setServerErrors((current) => ({ ...current, [k]: undefined }))
    },
    error: errorFor(k),
  })
  // The phone format is checked as you type; the other fields wait for the first submit.
  const errorFor = (k) => ((submitted || k === 'phone') && clientErrors[k] ? t(clientErrors[k]) : serverErrors[k])

  const submit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    setServerErrors({})

    const [firstInvalid] = Object.keys(clientErrors)
    if (firstInvalid) {
      e.currentTarget.elements.namedItem(firstInvalid)?.focus()
      return
    }

    const payload = new FormData()
    payload.append('name', form.name.trim())
    payload.append('phone', normalizePhone(form.phone))
    payload.append('address', form.address.trim())
    payload.append('city_id', form.city_id ?? '')
    if (form.password) {
      for (const k of Object.keys(NO_PASSWORD)) payload.append(k, form[k])
    }
    if (photo) payload.append('avatar', photo.file)

    setSaving(true)
    try {
      const saved = await updateProfile(payload)
      setForm(fromUser(saved))
      setPhoto(null)
      setPhotoError(null)
      setSubmitted(false)
      toast.success(t('account.saved'))
    } catch (err) {
      const { errors, message } = parseApiError(err)
      setServerErrors(errors)
      if (errors.avatar) setPhotoError(errors.avatar[0])
      toast.error(Object.keys(errors).length ? t('listingForm.fixFields') : message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-navy-900">{t('account.title')}</h1>
        <p className="mt-1 text-slate-500">{t('account.subtitle')}</p>

        <form onSubmit={submit} noValidate className="mt-8 space-y-6">
          <section className="card space-y-5 p-6">
            <h2 className="font-semibold text-navy-900">{t('account.personal')}</h2>
            <div className="flex items-center gap-5">
              <Avatar src={photo?.url ?? user.avatar_url} name={user.name} size="xl" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => fileInput.current.click()}>
                    <Camera className="size-4" /> {t('account.changePhoto')}
                  </Button>
                  {photo && <Button type="button" variant="ghost" size="sm" onClick={() => { setPhoto(null); setPhotoError(null) }}>{t('account.discardPhoto')}</Button>}
                </div>
                <input ref={fileInput} type="file" name="avatar" accept={AVATAR_TYPES.join(',')} onChange={choosePhoto} className="hidden" />
                {photoError ? (
                  <p role="alert" className="mt-2 text-xs font-medium text-rose-600">{photoError.startsWith('validation.') ? t(photoError) : photoError}</p>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">{t(photo ? 'account.photoPreview' : 'account.photoHint')}</p>
                )}
              </div>
            </div>
            <Field label={t('auth.fullName')} error={errorFor('name')} required>
              <Input icon={User} autoComplete="name" maxLength={120} {...field('name')} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t('auth.email')} hint={t('account.emailHint')}>
                <Input type="email" icon={Mail} value={user.email ?? ''} disabled readOnly />
              </Field>
              <Field label={t('auth.phone')} error={errorFor('phone')}>
                <Input type="tel" icon={Phone} autoComplete="tel" placeholder="+212 6…" {...field('phone')} />
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t('account.address')} error={errorFor('address')}>
                <Input icon={MapPin} autoComplete="street-address" maxLength={255} {...field('address')} />
              </Field>
              <Field label={t('auth.city')} error={errorFor('city_id')}>
                <Select {...field('city_id')}>
                  <option value="">{t('common.select')}</option>
                  {cities.map((c) => <option key={c.id} value={c.id}>{cityName(c)}</option>)}
                </Select>
              </Field>
            </div>
          </section>

          <section className="card space-y-5 p-6">
            <div>
              <h2 className="font-semibold text-navy-900">{t('account.security')}</h2>
              <p className="mt-0.5 text-sm text-slate-500">{t('account.securityHint')}</p>
            </div>
            <Field label={t('account.currentPassword')} error={errorFor('current_password')}>
              <Input type="password" icon={Lock} autoComplete="current-password" {...field('current_password')} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t('account.newPassword')} error={errorFor('password')} hint={t('auth.passwordHint')}>
                <Input type="password" icon={Lock} autoComplete="new-password" {...field('password')} />
              </Field>
              <Field label={t('auth.confirmPassword')} error={errorFor('password_confirmation')}>
                <Input type="password" icon={Lock} autoComplete="new-password" {...field('password_confirmation')} />
              </Field>
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" size="lg" loading={saving}><Save className="size-4" /> {t('account.save')}</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
