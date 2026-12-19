import api, { ensureCsrfCookie } from '@/lib/api'

const unwrap = (res) => res.data

/** Serialises filters into Laravel-friendly query params (arrays → comma lists, empties dropped). */
export function toQuery(filters = {}) {
  const out = {}
  for (const [k, v] of Object.entries(filters)) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) continue
    out[k] = Array.isArray(v) ? v.join(',') : v
  }
  return out
}

export const authService = {
  async login(credentials) {
    await ensureCsrfCookie(true)
    return api.post('/auth/login', credentials).then(unwrap)
  },
  async register(payload) {
    await ensureCsrfCookie(true)
    return api.post('/auth/register', payload).then(unwrap)
  },
  logout: () => api.post('/auth/logout').then(unwrap),
  me: () => api.get('/me').then(unwrap),
}

export const userService = {
  // POST because PHP only reads multipart/form-data uploads on POST requests.
  updateProfile: (form) => api.post('/user/profile', form).then(unwrap),
}

export const lookupService = {
  cities: () => api.get('/cities').then(unwrap),
  features: () => api.get('/features').then(unwrap),
  stats: () => api.get('/stats').then(unwrap),
}

export const propertyService = {
  search: (filters, signal) => api.get('/properties', { params: toQuery(filters), signal }).then(unwrap),
  map: (filters, signal) => api.get('/properties/map', { params: toQuery(filters), signal }).then(unwrap),
  show: (slug) => api.get(`/properties/${slug}`).then(unwrap),
  similar: (slug) => api.get(`/properties/${slug}/similar`).then(unwrap),
  inquire: (id, payload) => api.post(`/properties/${id}/inquiries`, payload).then(unwrap),
}

export const favoriteService = {
  list: () => api.get('/favorites').then(unwrap),
  ids: () => api.get('/favorites/ids').then(unwrap),
  add: (id) => api.post(`/favorites/${id}`).then(unwrap),
  remove: (id) => api.delete(`/favorites/${id}`).then(unwrap),
}

export const dashboardService = {
  stats: (days = 30) => api.get('/dashboard/stats', { params: { days } }).then(unwrap),
  listings: (params) => api.get('/dashboard/properties', { params: toQuery(params) }).then(unwrap),
  listing: (id) => api.get(`/dashboard/properties/${id}`).then(unwrap),
  create: (payload) => api.post('/dashboard/properties', payload).then(unwrap),
  update: (id, payload) => api.patch(`/dashboard/properties/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/dashboard/properties/${id}`),
  setStatus: (id, status) => api.patch(`/dashboard/properties/${id}/status`, { status }).then(unwrap),

  uploadImages: (id, files, onProgress) => {
    const form = new FormData()
    files.forEach((f) => form.append('images[]', f))
    return api
      .post(`/dashboard/properties/${id}/images`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
      })
      .then(unwrap)
  },
  reorderImages: (id, order) => api.patch(`/dashboard/properties/${id}/images/reorder`, { order }).then(unwrap),
  setCover: (id, imageId) => api.patch(`/dashboard/properties/${id}/images/${imageId}/cover`).then(unwrap),
  deleteImage: (id, imageId) => api.delete(`/dashboard/properties/${id}/images/${imageId}`),

  inquiries: (params) => api.get('/dashboard/inquiries', { params: toQuery(params) }).then(unwrap),
  updateInquiry: (id, payload) => api.patch(`/dashboard/inquiries/${id}`, payload).then(unwrap),
}

export const adminService = {
  analytics: (days = 30) => api.get('/admin/analytics', { params: { days } }).then(unwrap),
  listings: (params) => api.get('/admin/listings', { params: toQuery(params) }).then(unwrap),
  approve: (id) => api.post(`/admin/listings/${id}/approve`).then(unwrap),
  reject: (id, reason) => api.post(`/admin/listings/${id}/reject`, { reason }).then(unwrap),
  feature: (id, is_featured) => api.post(`/admin/listings/${id}/feature`, { is_featured }).then(unwrap),
  users: (params) => api.get('/admin/users', { params: toQuery(params) }).then(unwrap),
  createUser: (payload) => api.post('/admin/users', payload).then(unwrap),
  saveUser: (id, payload) => api.put(`/admin/users/${id}`, payload).then(unwrap),
  updateUser: (id, payload) => api.patch(`/admin/users/${id}`, payload).then(unwrap),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  agencies: (params) => api.get('/admin/agencies', { params: toQuery(params) }).then(unwrap),
  verifyAgency: (id, is_verified) => api.patch(`/admin/agencies/${id}/verify`, { is_verified }).then(unwrap),
}
