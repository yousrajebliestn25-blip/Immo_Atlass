/**
 * In-browser mock of the Laravel API (enabled with VITE_USE_MOCK=true).
 *
 * It serves the same JSON contract as the real API Resources, built from
 * the same seed.json the Laravel seeders use, so the UI can be previewed
 * without PHP/MySQL. State lives in memory (reset on reload); the logged-in
 * user is remembered in localStorage.
 */
import { AxiosError } from 'axios'
import { normalizePhone, normalizeRegistration, validateAvatar, validatePrice, validateProfile, validateRegistration, validateUser } from '@/lib/validation'
import i18n from '@/i18n'
import seed from './seed.json'
import { allTranslations, localized } from '@/lib/localize'

const DAY = 86_400_000
const NOW = Date.now()
const iso = (t) => new Date(t).toISOString()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const slugify = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const sized = (url, w) => url.replace(/([?&])w=\d+/, `$1w=${w}`)
const hash = (n) => {
  const x = Math.sin(n * 9301 + 49297) * 233280
  return x - Math.floor(x)
}
const ROLE_NAMES = { admin: 'Administrator', agency: 'Agency', owner: 'Owner', client: 'Client' }
const AUTH_KEY = 'immo.mock.uid'
const TEXT_FIELDS = ['title', 'description', 'neighborhood', 'address']
const excerptOf = (text) => (text.length > 140 ? `${text.slice(0, 137)}...` : text)
const mapText = (value, fn) => Object.fromEntries(Object.entries(value).map(([lang, text]) => [lang, fn(text)]))
const searchText = (...values) => values.map(allTranslations).join(' ').toLowerCase()
/** Writes text typed in one language into a { fr, ar, en } field, keeping the other languages. */
function mergeText(current, text, lang) {
  if (!text) return null
  return text === localized(current, lang) ? current : { ...current, [lang]: text }
}
const contentLang = (body) => body.content_locale || i18n.resolvedLanguage
const listingSlug = (title) => slugify(localized(title, 'fr')) || 'bien'

/* ─────────────────────────── Database ─────────────────────────── */

function buildDb() {
  const cities = seed.cities.map((c, i) => ({ id: i + 1, ...c }))
  const features = seed.features.map((f, i) => ({ id: i + 1, ...f }))

  const users = seed.users.map((u, i) => ({
    id: i + 1, name: u.name, email: u.email, phone: u.phone, whatsapp: u.whatsapp ?? null,
    avatar_url: u.avatar ?? null, role: u.role, agency_slug: u.agency ?? null, owns_agency: !!u.owns_agency,
    is_active: true, created_at: iso(NOW - (220 - i * 9) * DAY), last_login_at: iso(NOW - i * 3_600_000),
  }))
  ;['Ghita Amrani', 'Ayoub Kettani', 'Nora Idrissi', 'Julien Moreau', 'Salma Rami', 'Yassine Alami', 'Hiba Naciri', 'Marc Dubois']
    .forEach((name, k) => users.push({
      id: users.length + 1, name, email: `${slugify(name).replace('-', '.')}@gmail.com`,
      phone: `+2126${61000000 + k * 791_311}`.slice(0, 13), whatsapp: null, avatar_url: null, role: 'client',
      agency_slug: null, owns_agency: false, is_active: k !== 5,
      created_at: iso(NOW - (k * 11 + 3) * DAY), last_login_at: iso(NOW - k * DAY),
    }))

  const agencies = seed.agencies.map((a, i) => ({
    id: i + 1, name: a.name, slug: a.slug, description: a.description, logo_url: a.logo, phone: a.phone,
    email: a.email, website: a.website, address: a.address, registration_number: a.registration_number,
    is_verified: a.is_verified, verified_at: a.is_verified ? iso(NOW - 90 * DAY) : null,
    city_id: cities.find((c) => c.slug === a.city).id, owner_id: null, created_at: iso(NOW - (300 - i * 20) * DAY),
  }))
  users.forEach((u) => {
    const ag = agencies.find((a) => a.slug === u.agency_slug)
    u.agency_id = ag?.id ?? null
    if (u.owns_agency && ag) ag.owner_id = u.id
  })

  const byEmail = Object.fromEntries(users.map((u) => [u.email, u]))
  const admin = byEmail['admin@immo.ma']
  let imageId = 1
  let logId = 1

  const properties = seed.properties.map((p, i) => {
    const lister = byEmail[p.lister]
    const created = NOW - p.days_ago * DAY
    const reviewed = p.moderation_status !== 'pending'
    const approved = p.moderation_status === 'approved'
    const logs = [{ id: logId++, action: 'submitted', note: null, actor: { id: lister.id, name: lister.name }, created_at: iso(created) }]
    if (reviewed) logs.unshift({ id: logId++, action: p.moderation_status, note: p.rejection_reason, actor: { id: admin.id, name: admin.name }, created_at: iso(created + 5 * 3_600_000) })
    return {
      ...Object.fromEntries(Object.entries(p).filter(([k]) => !['city', 'lister', 'features', 'images', 'days_ago'].includes(k))),
      id: i + 1,
      slug: listingSlug(p.title),
      city_id: cities.find((c) => c.slug === p.city).id,
      user_id: lister.id,
      agency_id: lister.agency_id,
      feature_ids: p.features.map((s) => features.find((f) => f.slug === s).id),
      images: p.images.map((url, j) => ({ id: imageId++, url, is_cover: j === 0, sort_order: j })),
      views_count: approved ? p.views_count : 0,
      created_at: iso(created),
      updated_at: iso(created),
      published_at: approved ? iso(created + 5 * 3_600_000) : null,
      reviewed_at: reviewed ? iso(created + 5 * 3_600_000) : null,
      logs,
    }
  })

  const STATUSES = ['new', 'new', 'contacted', 'qualified', 'closed']
  const inquiries = []
  properties.filter((p) => p.moderation_status === 'approved').forEach((p) => {
    const n = Math.floor(hash(p.id) * 5)
    for (let k = 0; k < n; k++) {
      const { name, email, phone, message } = seed.leads[(p.id + k) % seed.leads.length]
      const created = NOW - Math.floor(hash(p.id * 7 + k) * 26 * DAY) - k * 3_600_000
      const status = STATUSES[Math.floor(hash(p.id * 13 + k) * STATUSES.length)]
      inquiries.push({
        id: inquiries.length + 1, property_id: p.id, recipient_id: p.user_id, name, email, phone, message,
        channel: phone ? 'form' : 'whatsapp', status, read_at: status === 'new' ? null : iso(created + 7_200_000),
        created_at: iso(created),
      })
    }
  })
  inquiries.sort((a, b) => b.created_at.localeCompare(a.created_at))

  const favorites = new Map()
  users.filter((u) => u.role === 'client').forEach((u) => {
    favorites.set(u.id, new Set([1, 2, 7, 15, 22].filter((_, k) => hash(u.id * 3 + k) > 0.35)))
  })

  return { cities, features, users, agencies, properties, inquiries, favorites, imageId, logId }
}

const db = buildDb()

/* ─────────────────────────── Helpers ─────────────────────────── */

const cityById = (id) => db.cities.find((c) => c.id === id)
const userById = (id) => db.users.find((u) => u.id === id)
const agencyById = (id) => db.agencies.find((a) => a.id === id)
const ownedAgencyId = (u) => db.agencies.find((a) => a.owner_id === u?.id)?.id ?? null
const isAdmin = (u) => u?.role === 'admin'
const canManage = (u, p) =>
  !!u && (isAdmin(u) || p.user_id === u.id || (p.agency_id && p.agency_id === ownedAgencyId(u)))
const managedIds = (u) => db.properties.filter((p) => !p.deleted && canManage(u, p) && (!isAdmin(u) || p.user_id === u.id || p.agency_id === ownedAgencyId(u))).map((p) => p.id)

function dailyViews(p, daysAgo) {
  if (p.moderation_status !== 'approved') return 0
  const base = Math.max(3, Math.floor(p.views_count / 45))
  const day = new Date(NOW - daysAgo * DAY).getDay()
  const weekend = day === 0 || day === 6 ? 1.4 : 1
  const trend = 1 + (29 - daysAgo) / 60
  return Math.round(base * weekend * trend * (0.7 + hash(p.id * 31 + daysAgo) * 0.6))
}

function series(days, fn) {
  return Array.from({ length: days }, (_, k) => {
    const daysAgo = days - 1 - k
    return { date: iso(NOW - daysAgo * DAY).slice(0, 10), value: fn(daysAgo) }
  })
}

const countOnDay = (items, daysAgo) => {
  const d = iso(NOW - daysAgo * DAY).slice(0, 10)
  return items.filter((x) => x.created_at.slice(0, 10) === d).length
}

/* ─────────────────────────── Serializers (mirror Laravel Resources) ─────────────────────────── */

const imageOut = (img) => ({
  id: img.id,
  url: img.blob ?? sized(img.url, 1920),
  md: img.blob ?? sized(img.url, 1024),
  thumb: img.blob ?? sized(img.url, 480),
  alt: null, is_cover: img.is_cover, sort_order: img.sort_order, processing: false,
})
const cityOut = (c, withCount = false) => c && ({
  id: c.id, name: c.name, slug: c.slug, region: c.region, country_code: c.country_code,
  latitude: c.latitude, longitude: c.longitude,
  ...(withCount ? { properties_count: db.properties.filter((p) => !p.deleted && p.city_id === c.id && p.moderation_status === 'approved').length } : {}),
})
const agencyOut = (a, viewer) => a && ({
  id: a.id, name: a.name, slug: a.slug, description: a.description, logo_url: a.logo_url,
  has_phone: !!a.phone, ...(viewer ? { phone: a.phone, email: a.email } : {}),
  website: a.website, address: a.address, is_verified: a.is_verified, verified_at: a.verified_at,
  created_at: a.created_at, city: cityOut(cityById(a.city_id)),
  ...(isAdmin(viewer) ? {
    registration_number: a.registration_number,
    owner: (({ id, name, email }) => ({ id, name, email }))(userById(a.owner_id) ?? {}),
    agents_count: db.users.filter((u) => u.agency_id === a.id).length,
    properties_count: db.properties.filter((p) => !p.deleted && p.agency_id === a.id).length,
  } : {}),
})
const userOut = (u, viewer) => {
  if (!u) return null
  const priv = viewer && (viewer.id === u.id || isAdmin(viewer))
  const owned = db.agencies.find((a) => a.owner_id === u.id)
  return {
    id: u.id, name: u.name, avatar_url: u.avatar_url,
    has_phone: !!(u.whatsapp || u.phone), ...(viewer ? { phone: u.phone, whatsapp: u.whatsapp } : {}),
    role: { slug: u.role, name: ROLE_NAMES[u.role] }, agency: agencyOut(agencyById(u.agency_id), viewer),
    owned_agency: owned ? agencyOut(owned, viewer) : null, created_at: u.created_at,
    ...(priv ? { email: u.email, address: u.address ?? null, city_id: u.city_id ?? null, is_active: u.is_active, last_login_at: u.last_login_at } : {}),
    ...(isAdmin(viewer) ? { listings_count: db.properties.filter((p) => !p.deleted && p.user_id === u.id).length } : {}),
  }
}
function propertyOut(p, viewer, { detail = false } = {}) {
  const imgs = [...p.images].sort((a, b) => a.sort_order - b.sort_order)
  const cover = imgs.find((i) => i.is_cover) ?? imgs[0]
  const area = p.surface_area || p.land_area
  const manage = canManage(viewer, p)
  return {
    id: p.id, reference: p.reference, slug: p.slug, title: p.title,
    ...(detail ? { description: p.description } : {}),
    excerpt: mapText(p.description, excerptOf),
    transaction_type: p.transaction_type, property_type: p.property_type, price: p.price, currency: p.currency,
    rent_period: p.rent_period, price_per_sqm: area && p.transaction_type === 'sale' ? Math.round(p.price / area) : null,
    surface_area: p.surface_area, land_area: p.land_area, bedrooms: p.bedrooms, bathrooms: p.bathrooms,
    floor: p.floor, year_built: p.year_built, parking_spaces: p.parking_spaces, is_furnished: p.is_furnished,
    address: p.address, neighborhood: p.neighborhood, latitude: p.latitude, longitude: p.longitude,
    status: p.status, is_featured: p.is_featured, views_count: p.views_count,
    published_at: p.published_at, created_at: p.created_at, updated_at: p.updated_at,
    is_favorite: !!viewer && !!db.favorites.get(viewer.id)?.has(p.id),
    cover: cover ? { url: imageOut(cover).md, thumb: imageOut(cover).thumb } : null,
    images_count: imgs.length,
    inquiries_count: db.inquiries.filter((q) => q.property_id === p.id).length,
    favorites_count: [...db.favorites.values()].filter((s) => s.has(p.id)).length,
    city: cityOut(cityById(p.city_id)),
    ...(detail ? {
      images: imgs.map(imageOut),
      features: p.feature_ids.map((id) => db.features.find((f) => f.id === id)),
      agent: userOut(userById(p.user_id), viewer),
      agency: agencyOut(agencyById(p.agency_id), viewer),
    } : {}),
    ...(manage ? {
      moderation_status: p.moderation_status, rejection_reason: p.rejection_reason, reviewed_at: p.reviewed_at,
      ...(detail ? { moderation_logs: p.logs.map((l) => ({ ...l, label: l.action[0].toUpperCase() + l.action.slice(1) })) } : {}),
    } : {}),
  }
}
const inquiryOut = (q) => {
  const p = db.properties.find((x) => x.id === q.property_id)
  const cover = p?.images.find((i) => i.is_cover) ?? p?.images[0]
  return {
    id: q.id, name: q.name, email: q.email, phone: q.phone, message: q.message, channel: q.channel,
    status: q.status, is_read: !!q.read_at, read_at: q.read_at, created_at: q.created_at,
    property: p && { id: p.id, slug: p.slug, title: p.title, reference: p.reference, thumb: cover && imageOut(cover).thumb },
  }
}

/* ─────────────────────────── Query helpers ─────────────────────────── */

function paginate(items, params, perPageDefault = 12) {
  const perPage = Number(params.per_page) || perPageDefault
  const total = items.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const page = Math.min(Math.max(1, Number(params.page) || 1), lastPage)
  const start = (page - 1) * perPage
  return {
    data: items.slice(start, start + perPage),
    meta: { current_page: page, last_page: lastPage, per_page: perPage, total, from: total ? start + 1 : null, to: Math.min(start + perPage, total) },
    links: {},
  }
}
const list = (v) => (Array.isArray(v) ? v : String(v ?? '').split(',').filter(Boolean))

function applyFilters(items, f) {
  const featureIds = list(f.features).map((s) => db.features.find((x) => x.slug === s)?.id)
  const q = f.q?.toLowerCase()
  let bbox = null
  if (f.bbox) bbox = String(f.bbox).split(',').map(Number)
  return items.filter((p) => {
    const area = p.surface_area ?? p.land_area
    if (f.city && cityById(p.city_id)?.slug !== f.city) return false
    if (f.transaction && p.transaction_type !== f.transaction) return false
    if (f.type && list(f.type).length && !list(f.type).includes(p.property_type)) return false
    if (f.status && p.status !== f.status) return false
    if (f.min_price && p.price < Number(f.min_price)) return false
    if (f.max_price && p.price > Number(f.max_price)) return false
    if (f.min_area && (area ?? 0) < Number(f.min_area)) return false
    if (f.max_area && (area ?? Infinity) > Number(f.max_area)) return false
    if (f.bedrooms && (p.bedrooms ?? 0) < Number(f.bedrooms)) return false
    if (f.bathrooms && (p.bathrooms ?? 0) < Number(f.bathrooms)) return false
    if (String(f.furnished) === 'true' || f.furnished === '1') { if (!p.is_furnished) return false }
    if (featureIds.length && !featureIds.every((id) => p.feature_ids.includes(id))) return false
    if (q && !searchText(p.title, p.neighborhood, p.reference, cityById(p.city_id)?.name).includes(q)) return false
    if (bbox) {
      const [s, w, n, e] = bbox
      if (p.latitude < s || p.latitude > n || p.longitude < w || p.longitude > e) return false
    }
    return true
  })
}

function sortItems(items, sort) {
  const by = {
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    area_desc: (a, b) => (b.surface_area ?? b.land_area ?? 0) - (a.surface_area ?? a.land_area ?? 0),
    popular: (a, b) => b.views_count - a.views_count,
  }[sort] ?? ((a, b) => (b.is_featured - a.is_featured) || (b.published_at ?? '').localeCompare(a.published_at ?? ''))
  return [...items].sort(by)
}

const published = () => db.properties.filter((p) => !p.deleted && p.moderation_status === 'approved')

/* ─────────────────────────── Errors ─────────────────────────── */

class HttpError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors
  }
}
const fail = (status, message, errors) => { throw new HttpError(status, message, errors) }
const invalid = (errors) => fail(422, Object.values(errors)[0][0], errors)
const required = (body, fields) => {
  const errors = {}
  fields.forEach((f) => {
    if (body[f] === undefined || body[f] === null || body[f] === '') errors[f] = [i18n.t('server.required', { field: i18n.t(`server.fields.${f}`, { defaultValue: f }) })]
  })
  if (Object.keys(errors).length) invalid(errors)
}
const findProperty = (id) => db.properties.find((p) => p.id === Number(id) && !p.deleted) ?? fail(404, i18n.t('server.listingNotFound'))
const requireUser = (viewer) => viewer ?? fail(401, i18n.t('server.unauthenticated'))
const nextId = (rows) => Math.max(0, ...rows.map((r) => r.id)) + 1
const passwordOf = (u) => u.password ?? 'password' // seeded demo accounts
/** Turns { field: translationKey } from lib/validation into a Laravel-style 422. */
const failIfInvalid = (errors) => {
  if (Object.keys(errors).length) invalid(Object.fromEntries(Object.entries(errors).map(([field, key]) => [field, [i18n.t(key)]])))
}
const requirePositivePrice = (price) => {
  const key = validatePrice(price)
  if (key) failIfInvalid({ price: key })
}
const ensureAgency = (user, name) => {
  if (user.role !== 'agency' || user.agency_id || ownedAgencyId(user)) return
  const agencyName = name || user.name
  const agency = { id: nextId(db.agencies), name: agencyName, slug: slugify(agencyName) || `agence-${user.id}`, owner_id: user.id, city_id: 1, is_verified: false, created_at: iso(Date.now()), email: user.email, phone: user.phone }
  db.agencies.push(agency)
  user.agency_id = agency.id
}
const requireRole = (viewer, ...roles) => {
  requireUser(viewer)
  if (!roles.includes(viewer.role)) fail(403, i18n.t('server.forbidden'))
  return viewer
}

/* ─────────────────────────── Routes ─────────────────────────── */

const routes = []
const route = (method, pattern, handler) => {
  const keys = []
  const regex = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)'))}$`)
  routes.push({ method, regex, keys, handler })
}

// Auth
route('post', '/auth/login', ({ body }) => {
  required(body, ['email', 'password'])
  const user = db.users.find((u) => u.email.toLowerCase() === String(body.email).toLowerCase())
  if (!user || body.password !== passwordOf(user) || !user.is_active) invalid({ email: [i18n.t('server.badCredentials')] })
  localStorage.setItem(AUTH_KEY, user.id)
  user.last_login_at = iso(Date.now())
  return { data: userOut(user, user) }
})
route('post', '/auth/register', ({ body }) => {
  required(body, ['account_type'])
  const errors = Object.fromEntries(Object.entries(validateRegistration(body)).map(([field, key]) => [field, [i18n.t(key)]]))
  const data = normalizeRegistration(body)
  if (!errors.email && db.users.some((u) => u.email.toLowerCase() === data.email)) errors.email = [i18n.t('validation.emailTaken')]
  if (Object.keys(errors).length) invalid(errors)
  const user = {
    id: nextId(db.users), password: body.password, name: data.name, email: data.email, phone: data.phone || null, whatsapp: data.phone || null,
    avatar_url: null, role: body.account_type, agency_id: null, is_active: true, created_at: iso(Date.now()), last_login_at: iso(Date.now()),
  }
  db.users.push(user)
  if (body.account_type === 'agency') {
    const agency = { id: nextId(db.agencies), name: data.agency_name, slug: slugify(data.agency_name), owner_id: user.id, city_id: Number(body.city_id) || 1, is_verified: false, created_at: iso(Date.now()), email: user.email, phone: user.phone }
    db.agencies.push(agency)
    user.agency_id = agency.id
  }
  localStorage.setItem(AUTH_KEY, user.id)
  return { status: 201, data: { data: userOut(user, user) } }
})
route('post', '/auth/logout', () => {
  localStorage.removeItem(AUTH_KEY)
  return { message: 'Logged out.' }
})
route('get', '/me', ({ viewer }) => ({ data: userOut(requireUser(viewer), viewer) }))

// My account
const updateProfile = ({ viewer, body: raw }) => {
  requireUser(viewer)
  const body = raw instanceof FormData ? Object.fromEntries(raw) : raw
  const photoError = body.avatar && validateAvatar(body.avatar)
  if (photoError) failIfInvalid({ avatar: photoError })
  failIfInvalid(validateProfile(body))
  if (body.password && body.current_password !== passwordOf(viewer)) failIfInvalid({ current_password: 'validation.currentPasswordWrong' })
  const phone = body.phone ? normalizePhone(body.phone) : null
  if (!viewer.whatsapp || viewer.whatsapp === viewer.phone) viewer.whatsapp = phone
  Object.assign(viewer, { name: body.name.trim(), phone, address: body.address || null, city_id: body.city_id ? Number(body.city_id) : null })
  if (body.password) viewer.password = body.password
  if (body.avatar) viewer.avatar_url = URL.createObjectURL(body.avatar)
  return { data: userOut(viewer, viewer) }
}
route('put', '/user/profile', updateProfile)
route('post', '/user/profile', updateProfile)

// Lookups
route('get', '/cities', () => ({
  data: db.cities.map((c) => cityOut(c, true)).sort((a, b) => b.properties_count - a.properties_count || localized(a.name).localeCompare(localized(b.name))),
}))
route('get', '/features', () => ({ data: db.features }))
route('get', '/stats', () => ({
  data: {
    listings: published().length,
    cities: new Set(published().map((p) => p.city_id)).size,
    agencies: db.agencies.filter((a) => a.is_verified).length,
  },
}))

// Public properties
route('get', '/properties', ({ params, viewer }) => {
  let items = applyFilters(published(), params)
  if (String(params.featured) === 'true' || params.featured === '1') items = items.filter((p) => p.is_featured)
  const page = paginate(sortItems(items, params.sort), params)
  return { ...page, data: page.data.map((p) => propertyOut(p, viewer)) }
})
route('get', '/properties/map', ({ params }) => ({
  data: applyFilters(published(), params).map((p) => {
    const cover = p.images.find((i) => i.is_cover) ?? p.images[0]
    return {
      id: p.id, slug: p.slug, title: p.title, lat: p.latitude, lng: p.longitude, price: p.price, currency: p.currency,
      rent_period: p.rent_period, transaction_type: p.transaction_type, property_type: p.property_type,
      bedrooms: p.bedrooms, surface_area: p.surface_area ?? p.land_area, thumb: cover && imageOut(cover).thumb,
    }
  }),
}))
route('get', '/properties/:slug/similar', ({ match }) => {
  const p = published().find((x) => x.slug === match.slug) ?? fail(404, i18n.t('server.notFound'))
  return {
    data: published()
      .filter((x) => x.id !== p.id && x.property_type === p.property_type && x.transaction_type === p.transaction_type)
      .sort((a, b) => (b.city_id === p.city_id) - (a.city_id === p.city_id) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price))
      .slice(0, 4).map((x) => propertyOut(x, null)),
  }
})
route('get', '/properties/:slug', ({ match, viewer }) => {
  const p = db.properties.find((x) => x.slug === match.slug && !x.deleted) ?? fail(404, i18n.t('server.listingNotFound'))
  if (p.moderation_status !== 'approved' && !canManage(viewer, p)) fail(404, i18n.t('server.listingNotFound'))
  if (p.moderation_status === 'approved') p.views_count += 1
  return { data: propertyOut(p, viewer, { detail: true }) }
})
route('post', '/properties/:id/inquiries', ({ match, body, viewer }) => {
  requireUser(viewer)
  const p = findProperty(match.id)
  if (body.website) fail(422, i18n.t('server.spam'))
  required(body, ['name', 'email', 'channel'])
  if (body.channel === 'form') required(body, ['message'])
  if (!/^\S+@\S+\.\S+$/.test(body.email)) invalid({ email: [i18n.t('server.emailInvalid')] })
  db.inquiries.unshift({
    id: db.inquiries.length + 1, property_id: p.id, recipient_id: p.user_id, sender_id: viewer.id,
    name: body.name, email: body.email, phone: body.phone || null,
    message: body.message || (body.channel === 'whatsapp'
      ? { fr: 'Contact établi via WhatsApp.', ar: 'تم التواصل عبر واتساب.', en: 'Contacted via WhatsApp.' }
      : { fr: 'Numéro de téléphone consulté.', ar: 'تم الاطلاع على رقم الهاتف.', en: 'Revealed phone number.' }),
    channel: body.channel, status: 'new', read_at: null, created_at: iso(Date.now()),
  })
  return { status: 201, data: { message: 'Your message has been sent. The agent will contact you shortly.' } }
})

// Favorites
const favSet = (viewer) => {
  if (!db.favorites.has(viewer.id)) db.favorites.set(viewer.id, new Set())
  return db.favorites.get(viewer.id)
}
route('get', '/favorites/ids', ({ viewer }) => ({ data: [...favSet(requireUser(viewer))] }))
route('get', '/favorites', ({ viewer, params }) => {
  const ids = [...favSet(requireUser(viewer))].reverse()
  const items = ids.map((id) => published().find((p) => p.id === id)).filter(Boolean)
  const page = paginate(items, params, 24)
  return { ...page, data: page.data.map((p) => propertyOut(p, viewer)) }
})
route('post', '/favorites/:id', ({ viewer, match }) => {
  favSet(requireUser(viewer)).add(findProperty(match.id).id)
  return { status: 201, data: { data: { property_id: Number(match.id), is_favorite: true } } }
})
route('delete', '/favorites/:id', ({ viewer, match }) => {
  favSet(requireUser(viewer)).delete(Number(match.id))
  return { data: { property_id: Number(match.id), is_favorite: false } }
})

// Dashboard
/** Same rough bounding box as StorePropertyRequest. */
const requireInMorocco = ({ latitude, longitude }) => {
  const outside = (v, min, max) => v !== undefined && !(Number(v) >= min && Number(v) <= max)
  if (outside(latitude, 20.7, 36) || outside(longitude, -17.2, -0.9)) invalid({ latitude: [i18n.t('server.outsideMorocco')] })
}
const DASH = ['agency', 'owner', 'admin']
const manageable = (viewer, id) => {
  const p = findProperty(id)
  if (!canManage(viewer, p)) fail(403, i18n.t('server.unauthorized'))
  return p
}
route('get', '/dashboard/stats', ({ viewer, params }) => {
  requireRole(viewer, ...DASH)
  const days = Number(params.days) || 30
  const ids = managedIds(viewer)
  const props = db.properties.filter((p) => ids.includes(p.id))
  const inq = db.inquiries.filter((q) => ids.includes(q.property_id))
  const from = NOW - days * DAY
  return {
    data: {
      kpis: {
        listings_total: props.length,
        listings_live: props.filter((p) => p.moderation_status === 'approved').length,
        listings_pending: props.filter((p) => p.moderation_status === 'pending').length,
        inquiries_new: inq.filter((q) => q.status === 'new').length,
        inquiries_period: inq.filter((q) => new Date(q.created_at) >= from).length,
        views_period: props.reduce((s, p) => s + Array.from({ length: days }, (_, d) => dailyViews(p, d)).reduce((a, b) => a + b, 0), 0),
        favorites_total: [...db.favorites.values()].reduce((s, set) => s + ids.filter((id) => set.has(id)).length, 0),
      },
      views_series: series(days, (d) => props.reduce((s, p) => s + dailyViews(p, d), 0)),
      inquiries_series: series(days, (d) => countOnDay(inq, d)),
      top_listings: props.filter((p) => p.moderation_status === 'approved').sort((a, b) => b.views_count - a.views_count).slice(0, 5)
        .map((p) => ({ id: p.id, slug: p.slug, title: p.title, views: p.views_count, inquiries: inq.filter((q) => q.property_id === p.id).length, thumb: sized(p.images[0]?.url ?? '', 480) })),
    },
  }
})
route('get', '/dashboard/properties', ({ viewer, params }) => {
  requireRole(viewer, ...DASH)
  const ids = managedIds(viewer)
  let items = db.properties.filter((p) => ids.includes(p.id))
  if (params.moderation) items = items.filter((p) => p.moderation_status === params.moderation)
  if (params.status) items = items.filter((p) => p.status === params.status)
  if (params.q) items = items.filter((p) => searchText(p.title, p.reference).includes(params.q.toLowerCase()))
  items.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const page = paginate(items, params, 15)
  return { ...page, data: page.data.map((p) => propertyOut(p, viewer)) }
})
route('post', '/dashboard/properties', ({ viewer, body }) => {
  requireRole(viewer, ...DASH)
  required(body, ['title', 'description', 'transaction_type', 'property_type', 'city_id', 'price', 'latitude', 'longitude'])
  if (String(body.description).length < 50) invalid({ description: [i18n.t('server.descriptionMin')] })
  requirePositivePrice(body.price)
  requireInMorocco(body)
  if (!body.surface_area) invalid({ surface_area: [i18n.t('server.required', { field: i18n.t('server.fields.surface_area') })] })
  const id = Math.max(...db.properties.map((p) => p.id)) + 1
  const now = iso(Date.now())
  const p = {
    ...pickListing(body), id, reference: `IMM-2026-${String(4200 + id).padStart(6, '0')}`,
    slug: `${listingSlug(body.title)}-${id}`, user_id: viewer.id, agency_id: viewer.agency_id ?? null,
    status: body.status || 'available', moderation_status: 'pending', rejection_reason: null, is_featured: false,
    views_count: 0, images: [], feature_ids: (body.features || []).map(Number), created_at: now, updated_at: now,
    published_at: null, reviewed_at: null, logs: [{ id: db.logId++, action: 'submitted', note: null, actor: { id: viewer.id, name: viewer.name }, created_at: now }],
  }
  TEXT_FIELDS.forEach((k) => { p[k] = mergeText(null, body[k], contentLang(body)) })
  db.properties.push(p)
  return { status: 201, data: { data: propertyOut(p, viewer, { detail: true }) } }
})
const LISTING_FIELDS = ['title', 'description', 'transaction_type', 'property_type', 'city_id', 'price', 'currency', 'rent_period', 'surface_area', 'land_area', 'bedrooms', 'bathrooms', 'floor', 'year_built', 'parking_spaces', 'is_furnished', 'address', 'neighborhood', 'latitude', 'longitude', 'status']
const NUMERIC = ['city_id', 'price', 'surface_area', 'land_area', 'bedrooms', 'bathrooms', 'floor', 'year_built', 'parking_spaces', 'latitude', 'longitude']
function pickListing(body) {
  const out = {}
  LISTING_FIELDS.forEach((k) => {
    if (body[k] === undefined) return
    out[k] = NUMERIC.includes(k) ? (body[k] === '' || body[k] === null ? null : Number(body[k])) : body[k]
  })
  if (out.transaction_type === 'sale') out.rent_period = null
  out.currency = 'MAD'
  return out
}
route('get', '/dashboard/properties/:id', ({ viewer, match }) => ({ data: propertyOut(manageable(requireRole(viewer, ...DASH), match.id), viewer, { detail: true }) }))
route('patch', '/dashboard/properties/:id', ({ viewer, match, body }) => {
  const p = manageable(requireRole(viewer, ...DASH), match.id)
  if ('price' in body) requirePositivePrice(body.price)
  requireInMorocco(body)
  const changes = pickListing(body)
  TEXT_FIELDS.forEach((k) => { if (k in changes) changes[k] = mergeText(p[k], changes[k], contentLang(body)) })
  const sensitive = ['title', 'description', 'price', 'property_type', 'transaction_type', 'latitude', 'longitude', 'city_id']
    .some((k) => k in changes && changes[k] !== p[k])
  Object.assign(p, changes, { updated_at: iso(Date.now()) })
  if (body.features) p.feature_ids = body.features.map(Number)
  if (sensitive && p.moderation_status !== 'pending' && !isAdmin(viewer)) {
    p.moderation_status = 'pending'
    p.logs.unshift({ id: db.logId++, action: 'resubmitted', note: null, actor: { id: viewer.id, name: viewer.name }, created_at: iso(Date.now()) })
  }
  return { data: propertyOut(p, viewer, { detail: true }) }
})
route('patch', '/dashboard/properties/:id/status', ({ viewer, match, body }) => {
  const p = manageable(requireRole(viewer, ...DASH), match.id)
  if (!['available', 'sold', 'rented'].includes(body.status)) invalid({ status: [i18n.t('server.statusInvalid')] })
  p.status = body.status
  p.updated_at = iso(Date.now())
  return { data: propertyOut(p, viewer) }
})
route('delete', '/dashboard/properties/:id', ({ viewer, match }) => {
  manageable(requireRole(viewer, ...DASH), match.id).deleted = true
  return { status: 204, data: null }
})
route('post', '/dashboard/properties/:id/images', ({ viewer, match, body }) => {
  const p = manageable(requireRole(viewer, ...DASH), match.id)
  const files = body instanceof FormData ? body.getAll('images[]') : []
  if (!files.length) invalid({ images: [i18n.t('server.photoRequired')] })
  if (p.images.length + files.length > 20) invalid({ images: [i18n.t('server.photoMax')] })
  const created = files.map((file, k) => {
    const img = { id: db.imageId++, url: '', blob: URL.createObjectURL(file), is_cover: p.images.length === 0 && k === 0, sort_order: p.images.length + k }
    p.images.push(img)
    return imageOut(img)
  })
  return { status: 201, data: { data: created } }
})
route('patch', '/dashboard/properties/:id/images/reorder', ({ viewer, match, body }) => {
  const p = manageable(requireRole(viewer, ...DASH), match.id)
  body.order.forEach((id, idx) => { const img = p.images.find((i) => i.id === Number(id)); if (img) img.sort_order = idx })
  return { data: [...p.images].sort((a, b) => a.sort_order - b.sort_order).map(imageOut) }
})
route('patch', '/dashboard/properties/:id/images/:imageId/cover', ({ viewer, match }) => {
  const p = manageable(requireRole(viewer, ...DASH), match.id)
  p.images.forEach((i) => { i.is_cover = i.id === Number(match.imageId) })
  return { data: [...p.images].sort((a, b) => a.sort_order - b.sort_order).map(imageOut) }
})
route('delete', '/dashboard/properties/:id/images/:imageId', ({ viewer, match }) => {
  const p = manageable(requireRole(viewer, ...DASH), match.id)
  const wasCover = p.images.find((i) => i.id === Number(match.imageId))?.is_cover
  p.images = p.images.filter((i) => i.id !== Number(match.imageId))
  if (wasCover && p.images[0]) p.images[0].is_cover = true
  return { status: 204, data: null }
})
route('get', '/dashboard/inquiries', ({ viewer, params }) => {
  requireRole(viewer, ...DASH)
  const ids = managedIds(viewer)
  let items = db.inquiries.filter((q) => ids.includes(q.property_id))
  if (params.status) items = items.filter((q) => q.status === params.status)
  if (params.property_id) items = items.filter((q) => q.property_id === Number(params.property_id))
  const page = paginate(items, params, 20)
  return { ...page, data: page.data.map(inquiryOut) }
})
route('patch', '/dashboard/inquiries/:id', ({ viewer, match, body }) => {
  requireRole(viewer, ...DASH)
  const q = db.inquiries.find((x) => x.id === Number(match.id)) ?? fail(404, i18n.t('server.notFound'))
  if (!managedIds(viewer).includes(q.property_id)) fail(403, i18n.t('server.unauthorized'))
  if (body.status) q.status = body.status
  if (body.is_read !== undefined) q.read_at = body.is_read ? iso(Date.now()) : null
  return { data: inquiryOut(q) }
})

// Admin
route('get', '/admin/analytics', ({ viewer, params }) => {
  requireRole(viewer, 'admin')
  const days = Number(params.days) || 30
  const live = published()
  const count = (arr, key) => arr.reduce((acc, x) => ((acc[key(x)] = (acc[key(x)] || 0) + 1), acc), {})
  const byCity = Object.entries(count(live, (p) => cityById(p.city_id).slug)).sort((a, b) => b[1] - a[1]).slice(0, 8)
  const from = NOW - days * DAY
  const all = db.properties.filter((p) => !p.deleted)
  return {
    data: {
      kpis: {
        listings_live: live.length,
        listings_pending: all.filter((p) => p.moderation_status === 'pending').length,
        users_total: db.users.length,
        agencies_total: db.agencies.length,
        inquiries_period: db.inquiries.filter((q) => new Date(q.created_at) >= from).length,
        views_period: live.reduce((s, p) => s + Array.from({ length: days }, (_, d) => dailyViews(p, d)).reduce((a, b) => a + b, 0), 0),
      },
      views_series: series(days, (d) => live.reduce((s, p) => s + dailyViews(p, d), 0)),
      inquiries_series: series(days, (d) => countOnDay(db.inquiries, d)),
      listings_series: series(days, (d) => countOnDay(all, d)),
      by_type: count(live, (p) => p.property_type),
      by_city: Object.fromEntries(byCity),
      by_moderation: count(all, (p) => p.moderation_status),
    },
  }
})
route('get', '/admin/listings', ({ viewer, params }) => {
  requireRole(viewer, 'admin')
  const mod = params.moderation ?? 'pending'
  let items = db.properties.filter((p) => !p.deleted && (!mod || p.moderation_status === mod))
  if (params.q) items = items.filter((p) => searchText(p.title, p.reference).includes(params.q.toLowerCase()))
  items.sort((a, b) => a.updated_at.localeCompare(b.updated_at))
  const page = paginate(items, params, 20)
  return { ...page, data: page.data.map((p) => propertyOut(p, viewer, { detail: true })) }
})
route('post', '/admin/listings/:id/approve', ({ viewer, match }) => {
  requireRole(viewer, 'admin')
  const p = findProperty(match.id)
  const now = iso(Date.now())
  Object.assign(p, { moderation_status: 'approved', rejection_reason: null, reviewed_at: now, published_at: p.published_at ?? now })
  p.logs.unshift({ id: db.logId++, action: 'approved', note: null, actor: { id: viewer.id, name: viewer.name }, created_at: now })
  return { data: propertyOut(p, viewer) }
})
route('post', '/admin/listings/:id/reject', ({ viewer, match, body }) => {
  requireRole(viewer, 'admin')
  if (!body.reason || body.reason.length < 10) invalid({ reason: [i18n.t('server.reasonMin')] })
  const p = findProperty(match.id)
  const now = iso(Date.now())
  Object.assign(p, { moderation_status: 'rejected', rejection_reason: body.reason, reviewed_at: now })
  p.logs.unshift({ id: db.logId++, action: 'rejected', note: body.reason, actor: { id: viewer.id, name: viewer.name }, created_at: now })
  return { data: propertyOut(p, viewer) }
})
route('post', '/admin/listings/:id/feature', ({ viewer, match, body }) => {
  requireRole(viewer, 'admin')
  const p = findProperty(match.id)
  p.is_featured = body.is_featured ?? !p.is_featured
  return { data: propertyOut(p, viewer) }
})
route('get', '/admin/users', ({ viewer, params }) => {
  requireRole(viewer, 'admin')
  let items = [...db.users].reverse()
  if (params.role) items = items.filter((u) => u.role === params.role)
  if (params.q) items = items.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(params.q.toLowerCase()))
  if (params.active !== undefined && params.active !== '') items = items.filter((u) => u.is_active === (String(params.active) === 'true' || params.active === '1'))
  const page = paginate(items, params, 20)
  return { ...page, data: page.data.map((u) => userOut(u, viewer)) }
})
const requireFreeEmail = (email, ignoreId) => {
  if (db.users.some((u) => u.id !== ignoreId && u.email.toLowerCase() === email)) failIfInvalid({ email: 'validation.emailTaken' })
}
route('post', '/admin/users', ({ viewer, body }) => {
  requireRole(viewer, 'admin')
  failIfInvalid(validateUser(body, { isNew: true }))
  const email = body.email.trim().toLowerCase()
  requireFreeEmail(email)
  const phone = body.phone ? normalizePhone(body.phone) : null
  const user = {
    id: nextId(db.users), name: body.name.trim(), email, phone, whatsapp: phone, password: body.password, role: body.role,
    avatar_url: null, agency_id: null, is_active: true, created_at: iso(Date.now()), last_login_at: null,
  }
  db.users.push(user)
  ensureAgency(user, body.agency_name)
  return { status: 201, data: { data: userOut(user, viewer) } }
})
const updateUser = ({ viewer, match, body }) => {
  requireRole(viewer, 'admin')
  const u = userById(Number(match.id)) ?? fail(404, i18n.t('server.notFound'))
  if (u.id === viewer.id) {
    if (body.is_active === false) invalid({ is_active: [i18n.t('server.selfDeactivate')] })
    if (body.role && body.role !== u.role) invalid({ role: [i18n.t('server.selfRole')] })
    if (body.password) invalid({ password: [i18n.t('server.selfPassword')] })
  }
  const changes = {}
  if (body.name !== undefined) { // full edit; the quick role / suspend controls send no name
    failIfInvalid(validateUser(body, { isNew: false }))
    const email = body.email.trim().toLowerCase()
    requireFreeEmail(email, u.id)
    const phone = body.phone ? normalizePhone(body.phone) : null
    if (!u.whatsapp || u.whatsapp === u.phone) changes.whatsapp = phone
    Object.assign(changes, { name: body.name.trim(), email, phone })
  }
  if (body.password) changes.password = body.password
  if (body.is_active !== undefined) changes.is_active = body.is_active
  if (body.role) changes.role = body.role
  Object.assign(u, changes)
  if (body.role) ensureAgency(u, body.agency_name)
  return { data: userOut(u, viewer) }
}
route('put', '/admin/users/:id', updateUser)
route('patch', '/admin/users/:id', updateUser)
route('delete', '/admin/users/:id', ({ viewer, match }) => {
  requireRole(viewer, 'admin')
  const id = Number(match.id)
  if (id === viewer.id) fail(422, i18n.t('server.selfDelete'))
  if (!userById(id)) fail(404, i18n.t('server.notFound'))
  db.properties.filter((p) => p.user_id === id).forEach((p) => { p.deleted = true })
  const agencyId = ownedAgencyId({ id })
  if (agencyId) {
    ;[...db.users, ...db.properties].forEach((row) => { if (row.agency_id === agencyId) row.agency_id = null })
    db.agencies = db.agencies.filter((a) => a.id !== agencyId)
  }
  db.users = db.users.filter((u) => u.id !== id)
  return { status: 204, data: null }
})
route('get', '/admin/agencies', ({ viewer, params }) => {
  requireRole(viewer, 'admin')
  let items = [...db.agencies].sort((a, b) => a.is_verified - b.is_verified)
  if (params.q) items = items.filter((a) => a.name.toLowerCase().includes(params.q.toLowerCase()))
  const page = paginate(items, params, 20)
  return { ...page, data: page.data.map((a) => agencyOut(a, viewer)) }
})
route('patch', '/admin/agencies/:id/verify', ({ viewer, match, body }) => {
  requireRole(viewer, 'admin')
  const a = agencyById(Number(match.id)) ?? fail(404, i18n.t('server.notFound'))
  a.is_verified = body.is_verified ?? true
  a.verified_at = a.is_verified ? iso(Date.now()) : null
  return { data: agencyOut(a, viewer) }
})

/* ─────────────────────────── Axios adapter ─────────────────────────── */

export async function mockAdapter(config) {
  await sleep(150 + Math.random() * 250)

  const method = (config.method || 'get').toLowerCase()
  const url = new URL(config.url, 'http://mock').pathname.replace(/^\/api/, '')
  let body = config.data
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch { /* keep raw */ }
  }
  body ??= {}
  const params = { ...(config.params || {}) }
  const viewer = userById(Number(localStorage.getItem(AUTH_KEY))) ?? null

  const respond = (status, data) => ({ data, status, statusText: String(status), headers: {}, config, request: {} })

  for (const r of routes) {
    if (r.method !== method) continue
    const m = url.match(r.regex)
    if (!m) continue
    const match = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]))
    try {
      const result = r.handler({ params, body, viewer: viewer?.is_active ? viewer : null, match })
      if (result && typeof result === 'object' && 'status' in result && 'data' in result && Object.keys(result).length === 2) {
        return respond(result.status, result.data)
      }
      return respond(200, result)
    } catch (e) {
      if (!(e instanceof HttpError)) throw e
      const response = respond(e.status, { message: e.message, ...(e.errors ? { errors: e.errors } : {}) })
      throw new AxiosError(e.message, e.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, {}, response)
    }
  }
  throw new AxiosError(`Mock route not found: ${method.toUpperCase()} ${url}`, AxiosError.ERR_BAD_REQUEST, config, {}, respond(404, { message: 'Not found.' }))
}
