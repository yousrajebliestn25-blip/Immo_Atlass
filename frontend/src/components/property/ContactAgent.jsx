import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BadgeCheck, CalendarDays, CheckCircle2, LogIn, Mail, MessageCircle, Phone, UserPlus } from 'lucide-react'
import { Avatar, Button, Field, Input, Modal, Textarea } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { parseApiError } from '@/lib/api'
import { whatsappLink } from '@/lib/format'
import { propertyService } from '@/services'
import { localized } from '@/lib/localize'

/**
 * Sticky sidebar card: message, visit request, WhatsApp and phone reveal.
 * Guests see every button, but each one only opens the sign-in prompt. The API enforces the
 * same rule: it refuses guest inquiries and never sends them phone numbers.
 */
export default function ContactAgent({ property }) {
  const { t } = useTranslation()
  const { user, status, isAuthenticated } = useAuth()
  const toast = useToast()
  const [intent, setIntent] = useState(null) // null | 'message' | 'visit' | 'whatsapp' | 'phone'
  const [phoneShown, setPhoneShown] = useState(false)
  const agent = property.agent
  const agency = property.agency
  const phone = agent?.whatsapp || agent?.phone || agency?.phone
  // Guests get no number, only the fact that there is one.
  const hasPhone = Boolean(phone || agent?.has_phone || agency?.has_phone)
  const checkingSession = status === 'loading'
  const close = () => setIntent(null)

  // WhatsApp clicks and phone reveals are recorded as leads for the agent.
  const track = (channel) =>
    propertyService.inquire(property.id, { channel, name: user.name, email: user.email, phone: user.phone }).catch(() => {})

  const waText = t('contact.whatsappText', { title: localized(property.title), ref: property.reference })
  const whatsapp = <><MessageCircle className="size-4" /> {t('contact.whatsapp')}</>

  return (
    <div className="card p-6">
      <div className="flex items-center gap-3.5">
        <Avatar src={agent?.avatar_url} name={agent?.name} size="lg" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-navy-900">{agent?.name}</p>
          {agency ? (
            <p className="flex items-center gap-1 truncate text-sm text-slate-500">
              <bdi>{agency.name}</bdi>
              {agency.is_verified && <BadgeCheck className="size-4 shrink-0 text-emerald-600" aria-label={t('contact.verifiedAgency')} />}
            </p>
          ) : (
            <p className="text-sm text-slate-500">{t('contact.privateOwner')}</p>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-2.5">
        <Button variant="primary" size="lg" disabled={checkingSession} onClick={() => setIntent('message')}><Mail className="size-4" /> {t('contact.messageAgent')}</Button>
        <Button variant="accent" size="lg" disabled={checkingSession} onClick={() => setIntent('visit')}><CalendarDays className="size-4" /> {t('contact.requestVisit')}</Button>
        {hasPhone && (
          isAuthenticated && phone ? (
            <Button variant="whatsapp" size="lg" href={whatsappLink(phone, waText)} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp')}>{whatsapp}</Button>
          ) : (
            <Button variant="whatsapp" size="lg" disabled={checkingSession} onClick={() => setIntent('whatsapp')}>{whatsapp}</Button>
          )
        )}
        {hasPhone && (
          isAuthenticated && phone && phoneShown ? (
            <Button variant="secondary" size="lg" href={`tel:${phone}`}><Phone className="size-4" /> <bdi dir="ltr">{phone}</bdi></Button>
          ) : (
            <Button variant="secondary" size="lg" disabled={checkingSession}
              onClick={() => { if (!isAuthenticated) return setIntent('phone'); setPhoneShown(true); track('phone_reveal') }}>
              <Phone className="size-4" /> {t('contact.showPhone')}
            </Button>
          )
        )}
      </div>

      <p className="mt-4 text-center text-xs text-slate-400">{t('contact.safety', { ref: property.reference })}</p>

      {/* Mounted only while open, so the form is pre-filled from the current account.
          If the session expires mid-form, the form gives way to the sign-in prompt. */}
      {intent && (isAuthenticated
        ? (intent === 'message' || intent === 'visit') && (
          <ContactModal visit={intent === 'visit'} onClose={close} property={property} onSent={() => toast.success(t('contact.sentToast'))} />
        )
        : <AuthPrompt onClose={close} />)}
    </div>
  )
}

/** Shown to guests: register or log in, then come back to this listing. */
function AuthPrompt({ onClose }) {
  const { t } = useTranslation()
  const { pathname, search } = useLocation()
  const state = { from: pathname + search }

  return (
    <Modal open onClose={onClose} title={t('contact.authTitle')} size="sm">
      <p className="text-sm text-slate-600">{t('contact.authRequired')}</p>
      <div className="mt-5 grid gap-2.5">
        <Button to="/register" state={state} variant="accent" size="lg"><UserPlus className="size-4" /> {t('contact.register')}</Button>
        <Button to="/login" state={state} variant="secondary" size="lg"><LogIn className="size-4 rtl:-scale-x-100" /> {t('contact.logIn')}</Button>
      </div>
    </Modal>
  )
}

function ContactModal({ visit, onClose, property, onSent }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [form, setForm] = useState(() => ({
    name: user.name ?? '', email: user.email ?? '', phone: user.phone ?? '',
    message: null, // null = untouched: show the default in the current language
    website: '',
  }))
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const message = form.message
    ?? t(visit ? 'contact.visitMessage' : 'contact.defaultMessage', { title: localized(property.title), ref: property.reference })

  const submit = async (e) => {
    e.preventDefault()
    setSending(true)
    setErrors({})
    try {
      await propertyService.inquire(property.id, { ...form, message, channel: 'form' })
      setSent(true)
      onSent?.()
    } catch (err) {
      setErrors(parseApiError(err).errors)
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={sent ? null : t(visit ? 'contact.requestVisit' : 'contact.modalTitle')} description={sent ? null : localized(property.title)}>
      {sent ? (
        <div className="py-6 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-emerald-50"><CheckCircle2 className="size-7 text-emerald-600" /></div>
          <h3 className="text-lg font-bold text-navy-900">{t('contact.sentTitle')}</h3>
          <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">{t('contact.sentText', { email: form.email })}</p>
          <Button className="mt-6" onClick={onClose}>{t('common.done')}</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('contact.fullName')} error={errors.name} required><Input name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoComplete="name" /></Field>
            <Field label={t('contact.phone')} error={errors.phone}><Input name="phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} placeholder="+212 6…" autoComplete="tel" /></Field>
          </div>
          <Field label={t('contact.email')} error={errors.email} required><Input name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} autoComplete="email" /></Field>
          <Field label={t('contact.message')} error={errors.message} required><Textarea name="message" rows={4} value={message} onChange={(e) => setForm({ ...form, message: e.target.value })} error={errors.message} /></Field>
          {/* Honeypot */}
          <input type="text" name="website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="hidden" tabIndex={-1} autoComplete="off" />
          <Button type="submit" size="lg" className="w-full" loading={sending}>{t('contact.send')}</Button>
          <p className="text-center text-xs text-slate-400">{t('contact.consent')}</p>
        </form>
      )}
    </Modal>
  )
}
