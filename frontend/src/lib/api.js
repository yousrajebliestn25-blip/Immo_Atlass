import axios from 'axios'
import { mockAdapter } from '@/mock/mockAdapter'
import i18n from '@/i18n'

export const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')
export const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true') === 'true'

/**
 * Single Axios instance for the whole SPA.
 * Sanctum SPA auth: session cookie + XSRF-TOKEN cookie echoed as X-XSRF-TOKEN.
 */
const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
  ...(USE_MOCK ? { adapter: mockAdapter } : {}),
})

let csrfPromise = null
export function ensureCsrfCookie(force = false) {
  if (USE_MOCK) return Promise.resolve()
  if (!csrfPromise || force) {
    csrfPromise = axios.get(`${API_ORIGIN}/sanctum/csrf-cookie`, { withCredentials: true }).catch((e) => {
      csrfPromise = null
      throw e
    })
  }
  return csrfPromise
}

/** Listeners notified on 401 so AuthContext can clear the session. */
const unauthorizedListeners = new Set()
export const onUnauthorized = (fn) => {
  unauthorizedListeners.add(fn)
  return () => unauthorizedListeners.delete(fn)
}

api.interceptors.request.use(async (config) => {
  config.headers['Accept-Language'] = i18n.resolvedLanguage
  const method = (config.method || 'get').toLowerCase()
  if (!['get', 'head', 'options'].includes(method)) await ensureCsrfCookie()
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response, config } = error
    // 419 = CSRF token mismatch / expired session cookie → refresh once and retry.
    if (response?.status === 419 && !config.__retried) {
      config.__retried = true
      await ensureCsrfCookie(true)
      return api(config)
    }
    if (response?.status === 401 && !config.url?.endsWith('/me')) {
      unauthorizedListeners.forEach((fn) => fn())
    }
    return Promise.reject(error)
  },
)

/** Normalises Laravel error payloads for forms and toasts. */
export function parseApiError(error) {
  const data = error?.response?.data
  return {
    status: error?.response?.status ?? 0,
    message: data?.message || i18n.t(error?.response ? 'errors.generic' : 'errors.network'),
    errors: data?.errors || {},
  }
}

export default api
