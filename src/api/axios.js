import axios from 'axios'

export const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '')

let refreshRequest

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { Accept: 'application/json' },
})

function isAuthEndpoint(config) {
  const path = (config.url || '').split('?')[0].replace(/^\/+/, '')
  return /^auth\/(login|signup|logout|refresh)$/.test(path)
}

function toApiError(error) {
  if (!error.response) return error
  const normalized = new Error(
    error.response.data?.message || error.message || 'The request could not be completed.',
  )
  normalized.status = error.response.status
  normalized.payload = error.response.data
  normalized.response = error.response
  return normalized
}

function refreshSession() {
  if (!refreshRequest) {
    refreshRequest = axios
      .post(`${API_BASE_URL}/auth/refresh`, {}, {
        withCredentials: true,
        headers: { Accept: 'application/json' },
      })
      .finally(() => {
        refreshRequest = undefined
      })
  }
  return refreshRequest
}

api.interceptors.request.use((config) => {
  config.withCredentials = true
  config.headers.set('Accept', 'application/json')
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }
  return config
})

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const config = error.config
    if (
      error.response?.status === 401 &&
      config &&
      !config._retriedAfterRefresh &&
      !isAuthEndpoint(config)
    ) {
      config._retriedAfterRefresh = true
      try {
        await refreshSession()
        return api.request(config)
      } catch (refreshError) {
        if (refreshError.response?.status === 401 && typeof window !== 'undefined') {
          window.dispatchEvent(new Event('civic:auth-expired'))
        }
        return Promise.reject(toApiError(refreshError))
      }
    }

    if (
      error.response?.status === 401 &&
      config?._retriedAfterRefresh &&
      !isAuthEndpoint(config) &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new Event('civic:auth-expired'))
    }

    return Promise.reject(toApiError(error))
  },
)

export { api }
export default api
