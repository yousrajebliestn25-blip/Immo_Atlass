import i18n, { currentLocale } from '@/i18n'
import { localized } from '@/lib/localize'

// Formatters read the active language at call time; components that use them call
// useTranslation() so they re-render when it changes.
const formatters = {}
const numberFormat = () => {
  const locale = currentLocale()
  formatters[locale] ??= new Intl.NumberFormat(locale, { maximumFractionDigits: 0 })
  return formatters[locale]
}

export const formatNumber = (n) => (n == null ? '—' : numberFormat().format(n))

export const currencyLabel = (code) => i18n.t(`currency.${code}`, { defaultValue: code })

/** 2850000, MAD → "2 850 000 MAD" */
export function formatPrice(price, currency = 'MAD', rentPeriod = null) {
  const amount = `${formatNumber(price)}\u00a0${currencyLabel(currency)}`
  return rentPeriod ? i18n.t(`price.${rentPeriod}`, { price: amount, defaultValue: amount }) : amount
}

/** Short label for map pins: 2 850 000 → "2.85M", 13 500 → "13.5K" */
export function compactPrice(price) {
  let v
  if (price >= 1_000_000) v = `${+(price / 1_000_000).toFixed(price >= 10_000_000 ? 1 : 2)}M`
  else if (price >= 1_000) v = `${+(price / 1_000).toFixed(price >= 100_000 ? 0 : 1)}K`
  else v = String(price)
  return v
}

export const formatArea = (m2) => (m2 ? `${formatNumber(m2)}\u00a0${i18n.t('units.sqm')}` : '—')

export function timeAgo(iso) {
  if (!iso) return ''
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  const units = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60],
  ]
  for (const [unit, secs] of units) {
    const v = Math.floor(s / secs)
    if (v >= 1) return new Intl.RelativeTimeFormat(currentLocale()).format(-v, unit)
  }
  return i18n.t('common.justNow')
}

export const formatDate = (iso, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? new Date(iso).toLocaleString(currentLocale(), options) : '—'

export const PROPERTY_TYPES = [{ value: 'apartment' }, { value: 'villa' }, { value: 'riad' }, { value: 'commercial' }]

export const typeLabel = (v) => i18n.t(`types.${v}`, { defaultValue: v })

// API records carry { fr, ar, en } names. Slug-only references (home page city tiles) use the UI strings.
export const cityName = (city) => (city ? localized(city.name) || i18n.t(`cities.${city.slug}`) : '')
export const featureName = (feature) => localized(feature.name)

export const cn = (...classes) => classes.flat().filter(Boolean).join(' ')

export const whatsappLink = (phone, text) =>
  `https://wa.me/${String(phone || '').replace(/[^\d]/g, '')}?text=${encodeURIComponent(text)}`

export const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3e9f3"/><stop offset="1" stop-color="#c3cfe2"/></linearGradient></defs><rect width="800" height="520" fill="url(#g)"/><path d="M330 330v-80l70-52 70 52v80h-48v-48h-44v48z" fill="#94a8c8"/></svg>`,
  )
