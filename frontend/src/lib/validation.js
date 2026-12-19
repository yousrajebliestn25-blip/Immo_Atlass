/**
 * Form rules. Mirror of backend/app/Http/Requests (Concerns/ValidatesAccountFields,
 * Auth, Profile, Admin and Property/StorePropertyRequest): change both together.
 */

// Latin or Arabic letters, their combining marks (accents, harakat) and spaces.
const NAME = /^(?:(?=\p{L})[\p{Script=Latin}\p{Script=Arabic}]|\p{M}| )+$/u
const EMAIL = /^[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i
const PHONE = /^\+?[1-9]\d{6,14}$/

export const ROLES = ['admin', 'agency', 'owner', 'client']

export const normalizePhone = (value) => String(value ?? '').replace(/[\s-]+/g, '')

/** The payload as the API should receive it. */
export const normalizeRegistration = (form) => ({
  ...form,
  name: String(form.name ?? '').trim(),
  email: String(form.email ?? '').trim().toLowerCase(),
  phone: normalizePhone(form.phone),
  agency_name: String(form.agency_name ?? '').trim(),
})

/* Each returns a translation key, or null when the value is valid. */
function nameError(name) {
  if (!name) return 'validation.nameRequired'
  if (!NAME.test(name)) return 'validation.nameLetters'
  if ([...name].length < 3) return 'validation.nameMin'
  if ([...name].length > 120) return 'validation.nameMax'
  return null
}
function emailError(email) {
  if (!email) return 'validation.emailRequired'
  if (email.length > 191 || !EMAIL.test(email)) return 'validation.emailInvalid'
  return null
}
// Optional, but must be a real international number when given.
const phoneError = (raw) => (String(raw ?? '').trim() && !PHONE.test(normalizePhone(raw)) ? 'validation.phoneInvalid' : null)
function passwordError(password) {
  if (!password) return 'validation.passwordRequired'
  if ([...password].length < 8) return 'validation.passwordMin'
  return null
}
function confirmationError(password, confirmation) {
  if (!confirmation) return 'validation.confirmRequired'
  if (confirmation !== password) return 'validation.confirmMismatch'
  return null
}
const onlyErrors = (checks) => Object.fromEntries(Object.entries(checks).filter(([, key]) => key))

/** Strictly positive, at most 2 decimals. */
export function validatePrice(value) {
  const text = String(value ?? '').trim()
  if (!text) return 'validation.priceRequired'
  if (!(Number(text) >= 0.01)) return 'validation.pricePositive'
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return 'validation.priceDecimals'
  if (Number(text) > 999_999_999_999) return 'validation.priceTooHigh'
  return null
}

/** Returns { field: translationKey } for every invalid field; {} when the form is valid. */
export function validateRegistration(form) {
  const { name, email, agency_name } = normalizeRegistration(form)
  const password = String(form.password ?? '')
  const agency = form.account_type === 'agency'

  return onlyErrors({
    name: nameError(name),
    email: emailError(email),
    phone: phoneError(form.phone),
    password: passwordError(password),
    password_confirmation: confirmationError(password, form.password_confirmation),
    agency_name: !agency ? null : !agency_name ? 'validation.agencyRequired' : [...agency_name].length > 150 ? 'validation.agencyMax' : null,
  })
}

export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024

export function validateAvatar(file) {
  if (!AVATAR_TYPES.includes(file.type)) return 'validation.avatarType'
  if (file.size > AVATAR_MAX_BYTES) return 'validation.avatarSize'
  return null
}

/** "My account": the password block is only checked once a new password is typed. */
export function validateProfile(form) {
  const password = String(form.password ?? '')

  return onlyErrors({
    name: nameError(String(form.name ?? '').trim()),
    phone: phoneError(form.phone),
    address: String(form.address ?? '').trim().length > 255 ? 'validation.addressMax' : null,
    current_password: password && !form.current_password ? 'validation.currentPasswordRequired' : null,
    password: password ? passwordError(password) : null,
    password_confirmation: password ? confirmationError(password, form.password_confirmation) : null,
  })
}

/** Admin "add / edit user": the password is mandatory only for a new account. */
export function validateUser(form, { isNew }) {
  const password = String(form.password ?? '')

  return onlyErrors({
    name: nameError(String(form.name ?? '').trim()),
    email: emailError(String(form.email ?? '').trim().toLowerCase()),
    phone: phoneError(form.phone),
    password: isNew || password ? passwordError(password) : null,
    agency_name: String(form.agency_name ?? '').trim().length > 150 ? 'validation.agencyMax' : null,
  })
}
