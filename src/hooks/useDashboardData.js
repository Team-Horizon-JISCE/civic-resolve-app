import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import { normalizeRole } from '../context/authHooks'

export default function useDashboardData(role, filters = {}) {
  const roleKey = normalizeRole(role)
  const filtersKey = JSON.stringify(filters)
  const [version, setVersion] = useState(0)
  const requestKey = `${roleKey}:${filtersKey}:${version}`
  const [result, setResult] = useState(null)
  const refresh = useCallback(() => setVersion((current) => current + 1), [])
  const currentResult = result?.key === requestKey
  const data = currentResult ? result.data : {}
  const loading = !currentResult || result.loading
  const error = currentResult ? result.error : ''

  useEffect(() => {
    let active = true
    const dateRange = JSON.parse(filtersKey)
    const analytics = ['overview']
    if (roleKey === 'WARD_ADMIN') analytics.push('ward-wise', 'sla-performance')
    if (roleKey === 'SUPER_ADMIN') {
      analytics.push('department-wise', 'ward-wise', 'monthly-trends', 'sla-performance')
    }

    const requests = analytics.map((endpoint) => [
      endpoint,
      api.get(`/analytics/${endpoint}`, { params: dateRange }),
    ])
    requests.push(
      ['notifications', api.get('/notifications', { params: { limit: 5 } })],
      ['unreadCount', api.get('/notifications/unread-count')],
    )
    if (roleKey === 'WARD_ADMIN' || roleKey === 'SUPER_ADMIN') {
      requests.push(['staff', api.get('/staff', { params: { page: 1, limit: 100 } })])
      requests.push(['sla-rules', api.get('/sla/rules')])
      requests.push(['sla-analytics', api.get('/sla/analytics')])
    }
    if (roleKey === 'SUPER_ADMIN') {
      requests.push(['departments', api.get('/departments')])
    }

    Promise.all(requests.map(async ([key, promise]) => [key, await promise]))
      .then((entries) => {
        if (active) {
          setResult({
            key: requestKey,
            data: Object.fromEntries(entries),
            loading: false,
            error: '',
          })
        }
      })
      .catch((requestError) => {
        if (active) setResult({ key: requestKey, data: {}, loading: false, error: requestError.message })
      })

    return () => {
      active = false
    }
  }, [roleKey, filtersKey, requestKey])

  return { data, loading, error, refresh }
}
