import { useTranslation } from 'react-i18next'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Building2, Lock, Mail, Phone, User, UserRound, Home as HomeIcon } from 'lucide-react'
import Logo from '@/components/layout/Logo'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { Button, Field, Input, Select } from '@/components/ui'
import { homeFor, useAuth } from '@/context/AuthContext'
import { useCities } from '@/hooks/useLookups'
import { parseApiError } from '@/lib/api'
import { cityName, cn } from '@/lib/format'
import { normalizeRegistration, validateRegistration } from '@/lib/validation'

const SIDE_IMAGE = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1600&q=80'

function AuthLayout({ title, subtitle, children }) {
  const { t } = useTranslation()
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-20">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <LanguageSwitcher />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <h1 className="text-3xl font-bold tracking-tight text-navy-900">{title}</h1>
          <p className="mt-2 text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden lg:block">
        <img src={SIDE_IMAGE} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 to-navy-950/10" />
        <blockquote className="absolute inset-x-12 bottom-12 text-white">
          <p className="text-2xl font-semibold leading-snug">{t('auth.quote')}</p>
          <footer className="mt-4 text-sm text-white/70">{t('auth.quoteAuthor')}</footer>
        </blockquote>
      </div>
    </div>
  )
}

export function Login() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrors({})
    try {
      const user = await login(form)
      navigate(location.state?.from ?? homeFor(user), { replace: true })
    } catch (err) {
      const { errors, message } = parseApiError(err)
      setErrors(Object.keys(errors).length ? errors : { email: [message] })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label={t('auth.email')} error={errors.email}>
          <Input type="email" icon={Mail} autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} autoFocus />
        </Field>
        <Field label={t('auth.password')} error={errors.password}>
          <Input type="password" icon={Lock} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={loading}>{t('auth.signIn')}</Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {t('auth.newHere')} <Link to="/register" state={location.state} className="font-semibold text-navy-900 hover:underline">{t('auth.createLink')}</Link>
      </p>
    </AuthLayout>
  )
}

const ACCOUNT_TYPES = [
  { value: 'client', label: 'auth.lookingLabel', description: 'auth.lookingDesc', icon: UserRound },
  { value: 'owner', label: 'auth.ownerLabel', description: 'auth.ownerDesc', icon: HomeIcon },
  { value: 'agency', label: 'auth.agencyLabel', description: 'auth.agencyDesc', icon: Building2 },
]

export function Register() {
  const { t } = useTranslation()
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const cities = useCities()
  const [form, setForm] = useState({
    account_type: ['client', 'owner', 'agency'].includes(params.get('type')) ? params.get('type') : 'client',
    name: '', email: '', phone: '', agency_name: '', city_id: '', password: '', password_confirmation: '',
  })
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  // Client errors are kept as translation keys, so they follow a language switch.
  const clientErrors = useMemo(() => validateRegistration(form), [form])
  const errorFor = (k) => {
    if ((submitted || touched[k]) && clientErrors[k]) return t(clientErrors[k])
    return serverErrors[k]
  }

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value })
    setServerErrors((current) => ({ ...current, [k]: undefined }))
  }
  const field = (k) => ({
    name: k,
    value: form[k],
    onChange: set(k),
    onBlur: () => form[k] && setTouched((current) => ({ ...current, [k]: true })),
    error: errorFor(k),
  })

  const submit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    setServerErrors({})
    setFormError('')

    const [firstInvalid] = Object.keys(clientErrors)
    if (firstInvalid) {
      e.currentTarget.elements.namedItem(firstInvalid)?.focus()
      return
    }

    setLoading(true)
    try {
      const user = await register(normalizeRegistration(form))
      navigate(location.state?.from ?? homeFor(user), { replace: true })
    } catch (err) {
      const { errors, message } = parseApiError(err)
      setServerErrors(errors)
      if (!Object.keys(errors).length) setFormError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid grid-cols-3 gap-2">
          {ACCOUNT_TYPES.map(({ value, label, description, icon: Icon }) => (
            <button key={value} type="button" onClick={() => setForm({ ...form, account_type: value })}
              className={cn('rounded-2xl border p-3 text-start transition', form.account_type === value ? 'border-navy-900 bg-navy-50 ring-1 ring-navy-900' : 'border-slate-200 hover:border-slate-300')}>
              <Icon className="size-5 text-navy-700" />
              <p className="mt-2 text-sm font-semibold text-navy-900">{t(label)}</p>
              <p className="text-xs text-slate-500">{t(description)}</p>
            </button>
          ))}
        </div>

        {form.account_type === 'agency' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('auth.agencyName')} error={errorFor('agency_name')} required><Input icon={Building2} maxLength={150} {...field('agency_name')} /></Field>
            <Field label={t('auth.city')} error={errorFor('city_id')}>
              <Select {...field('city_id')}>
                <option value="">{t('common.select')}</option>
                {cities.map((c) => <option key={c.id} value={c.id}>{cityName(c)}</option>)}
              </Select>
            </Field>
          </div>
        )}

        <Field label={t('auth.fullName')} error={errorFor('name')} required><Input icon={User} autoComplete="name" maxLength={120} {...field('name')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.email')} error={errorFor('email')} required><Input type="email" icon={Mail} autoComplete="email" maxLength={191} {...field('email')} /></Field>
          <Field label={t('auth.phone')} error={errorFor('phone')}><Input type="tel" icon={Phone} autoComplete="tel" placeholder="+212 6…" {...field('phone')} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.password')} error={errorFor('password')} hint={t('auth.passwordHint')} required><Input type="password" icon={Lock} autoComplete="new-password" {...field('password')} /></Field>
          <Field label={t('auth.confirmPassword')} error={errorFor('password_confirmation')} required><Input type="password" icon={Lock} autoComplete="new-password" {...field('password_confirmation')} /></Field>
        </div>
        {formError && <p role="alert" className="text-sm font-medium text-rose-600">{formError}</p>}
        <Button type="submit" size="lg" className="w-full" loading={loading}>{t('auth.createAccount')}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        {t('auth.registered')} <Link to="/login" state={location.state} className="font-semibold text-navy-900 hover:underline">{t('auth.signIn')}</Link>
      </p>
    </AuthLayout>
  )
}
