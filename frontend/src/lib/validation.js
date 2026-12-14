/**
 * Registration rules. Mirror of backend/app/Http/Requests/Auth/RegisterRequest.php:
 * change both together.
 */

// Latin or Arabic letters, their combining marks (accents, harakat) and spaces.
const NAME = /^(?:(?=\p{L})[\p{Script=Latin}\p{Script=Arabic}]|\p{M}| )+$/u
const EMAIL = /^[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i
const PHONE = /^\+?[1-9]\d{6,14}$/

export const normalizePhone = (value) => String(value ?? '').replace(/[\s-]+/g, '')

/** The payload as the API should receive it. */
export const normalizeRegistration = (form) => ({
  ...form,
  name: String(form.name ?? '').trim(),
  email: String(form.email ?? '').trim().toLowerCase(),
  phone: normalizePhone(form.phone),
  agency_name: String(form.agency_name ?? '').trim(),
})

/** Returns { field: translationKey } for every invalid field; {} when the form is valid. */
export function validateRegistration(form) {
  const { name, email, phone, agency_name } = normalizeRegistration(form)
  const password = String(form.password ?? '')
  const errors = {}

  if (!name) errors.name = 'validation.nameRequired'
  else if (!NAME.test(name)) errors.name = 'validation.nameLetters'
  else if ([...name].length < 3) errors.name = 'validation.nameMin'
  else if ([...name].length > 120) errors.name = 'validation.nameMax'

  if (!email) errors.email = 'validation.emailRequired'
  else if (email.length > 191 || !EMAIL.test(email)) errors.email = 'validation.emailInvalid'

  // Optional, but must be a real international number when given.
  if (String(form.phone ?? '').trim() && !PHONE.test(phone)) errors.phone = 'validation.phoneInvalid'

  if (!password) errors.password = 'validation.passwordRequired'
  else if ([...password].length < 8) errors.password = 'validation.passwordMin'

  if (!form.password_confirmation) errors.password_confirmation = 'validation.confirmRequired'
  else if (form.password_confirmation !== password) errors.password_confirmation = 'validation.confirmMismatch'

  if (form.account_type === 'agency') {
    if (!agency_name) errors.agency_name = 'validation.agencyRequired'
    else if ([...agency_name].length > 150) errors.agency_name = 'validation.agencyMax'
  }

  return errors
}
