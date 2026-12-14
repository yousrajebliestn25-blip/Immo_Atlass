import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { BadgeCheck, CheckCircle2, Mail, MessageCircle, Phone } from 'lucide-react'
import { Avatar, Button, Field, Input, Modal, Textarea } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { parseApiError } from '@/lib/api'
import { whatsappLink } from '@/lib/format'
import { propertyService } from '@/services'
import { localized } from '@/lib/localize'

/** Sticky sidebar card with WhatsApp, phone reveal and message modal. */
export default function ContactAgent({ property }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [phoneShown, setPhoneShown] = useState(false)
  const agent = property.agent
  const agency = property.agency
  const phone = agent?.whatsapp || agent?.phone || agency?.phone

  // Logged-in visitors' WhatsApp clicks / phone reveals are recorded as leads for the agent.
  const track = (channel) => {
    if (!user) return
    propertyService.inquire(property.id, { channel, name: user.name, email: user.email, phone: user.phone }).catch(() => {})
  }

  const waText = t('contact.whatsappText', { title: localized(property.title), ref: property.reference })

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
        <Button variant="primary" size="lg" onClick={() => setOpen(true)}><Mail className="size-4" /> {t('contact.messageAgent')}</Button>
        {phone && (
          <Button variant="whatsapp" size="lg" href={whatsappLink(phone, waText)} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp')}>
            <MessageCircle className="size-4" /> {t('contact.whatsapp')}
          </Button>
        )}
        {phone && (
          phoneShown ? (
            <Button variant="secondary" size="lg" href={`tel:${phone}`}><Phone className="size-4" /> <bdi dir="ltr">{phone}</bdi></Button>
          ) : (
            <Button variant="secondary" size="lg" onClick={() => { setPhoneShown(true); track('phone_reveal') }}><Phone className="size-4" /> {t('contact.showPhone')}</Button>
          )
        )}
      </div>

      <p className="mt-4 text-center text-xs text-slate-400">{t('contact.safety', { ref: property.reference })}</p>

      <ContactModal open={open} onClose={() => setOpen(false)} property={property} onSent={() => toast.success(t('contact.sentToast'))} />
    </div>
  )
}

function ContactModal({ open, onClose, property, onSent }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [form, setForm] = useState(() => ({
    name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '',
    message: null, // null = untouched: show the default in the current language
    website: '',
  }))
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const message = form.message ?? t('contact.defaultMessage', { title: localized(property.title), ref: property.reference })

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

  const close = () => {
    onClose()
    setTimeout(() => setSent(false), 300)
  }

  return (
    <Modal open={open} onClose={close} title={sent ? null : t('contact.modalTitle')} description={sent ? null : localized(property.title)}>
      {sent ? (
        <div className="py-6 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-emerald-50"><CheckCircle2 className="size-7 text-emerald-600" /></div>
          <h3 className="text-lg font-bold text-navy-900">{t('contact.sentTitle')}</h3>
          <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">{t('contact.sentText', { email: form.email })}</p>
          <Button className="mt-6" onClick={close}>{t('common.done')}</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('contact.fullName')} error={errors.name} required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoComplete="name" /></Field>
            <Field label={t('contact.phone')} error={errors.phone}><Input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+212 6…" autoComplete="tel" /></Field>
          </div>
          <Field label={t('contact.email')} error={errors.email} required><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} autoComplete="email" /></Field>
          <Field label={t('contact.message')} error={errors.message} required><Textarea rows={4} value={message} onChange={(e) => setForm({ ...form, message: e.target.value })} error={errors.message} /></Field>
          {/* Honeypot */}
          <input type="text" name="website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="hidden" tabIndex={-1} autoComplete="off" />
          <Button type="submit" size="lg" className="w-full" loading={sending}>{t('contact.send')}</Button>
          <p className="text-center text-xs text-slate-400">{t('contact.consent')}</p>
        </form>
      )}
    </Modal>
  )
}
