import { useTranslation } from 'react-i18next'
import { useMemo, useState } from 'react'
import { Button, Field, Input, Modal, Select } from '@/components/ui'
import { useToast } from '@/context/ToastContext'
import { parseApiError } from '@/lib/api'
import { normalizePhone, ROLES, validateUser } from '@/lib/validation'
import { adminService } from '@/services'

/** Admin "add user" (no `user` prop) and "edit user" form. Mount it only while open. */
export default function UserFormModal({ user, isSelf = false, onClose, onSaved }) {
  const { t } = useTranslation()
  const toast = useToast()
  const isNew = !user
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    role: user?.role.slug ?? 'client',
    password: '',
    agency_name: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const clientErrors = useMemo(() => validateUser(form, { isNew }), [form, isNew])
  const errorFor = (k) => (submitted && clientErrors[k] ? t(clientErrors[k]) : serverErrors[k])
  const needsAgencyName = form.role === 'agency' && !user?.agency

  const field = (k) => ({
    name: k,
    value: form[k],
    onChange: (e) => {
      setForm((f) => ({ ...f, [k]: e.target.value }))
      setServerErrors((current) => ({ ...current, [k]: undefined }))
    },
    error: errorFor(k),
  })

  const submit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    setServerErrors({})
    if (Object.keys(clientErrors).length) return

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: normalizePhone(form.phone) || null,
      role: form.role,
      ...(form.password && { password: form.password }),
      ...(needsAgencyName && form.agency_name.trim() && { agency_name: form.agency_name.trim() }),
    }

    setSaving(true)
    try {
      await (isNew ? adminService.createUser(payload) : adminService.saveUser(user.id, payload))
      toast.success(t(isNew ? 'users.created' : 'users.updated', { name: payload.name }))
      onSaved()
    } catch (err) {
      const { errors, message } = parseApiError(err)
      setServerErrors(errors)
      if (!Object.keys(errors).length) toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={t(isNew ? 'users.addTitle' : 'users.editTitle')}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="user-form" loading={saving}>{t(isNew ? 'users.add' : 'listingForm.save')}</Button>
      </>}>
      <form id="user-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label={t('auth.fullName')} error={errorFor('name')} required><Input autoComplete="off" maxLength={120} {...field('name')} /></Field>
        <Field label={t('auth.email')} error={errorFor('email')} required><Input type="email" autoComplete="off" maxLength={191} {...field('email')} /></Field>
        <Field label={t('auth.phone')} error={errorFor('phone')}><Input type="tel" autoComplete="off" placeholder="+212 6…" {...field('phone')} /></Field>
        <Field label={t('users.role')} error={errorFor('role')} hint={isSelf ? t('users.selfRoleHint') : undefined} required>
          <Select {...field('role')} disabled={isSelf}>
            {ROLES.map((v) => <option key={v} value={v}>{t(`roles.${v}`)}</option>)}
          </Select>
        </Field>
        {needsAgencyName && (
          <Field label={t('auth.agencyName')} error={errorFor('agency_name')} hint={t('users.agencyNameHint')}>
            <Input maxLength={150} {...field('agency_name')} />
          </Field>
        )}
        {!isSelf && (
          <Field label={t(isNew ? 'auth.password' : 'account.newPassword')} error={errorFor('password')} hint={t(isNew ? 'auth.passwordHint' : 'users.passwordKeepHint')} required={isNew}>
            <Input type="password" autoComplete="new-password" {...field('password')} />
          </Field>
        )}
      </form>
    </Modal>
  )
}
