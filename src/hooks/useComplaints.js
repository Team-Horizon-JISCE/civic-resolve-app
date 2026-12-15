import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'

export default function useComplaints(filters = {}) {
  const filtersKey = JSON.stringify(filters)
  const [version, setVersion] = useState(0)
  const requestKey = `${filtersKey}:${version}`
  const [result, setResult] = useState(null)
  const refresh = useCallback(() => setVersion((current) => current + 1), [])
  const currentResult = result?.key === requestKey
  const complaints = currentResult ? result.complaints : []
  const pagination = currentResult ? result.pagination : { page: 1, limit: 8, total: 0 }
  const loading = !currentResult || result.loading
  const error = currentResult ? result.error : ''

  useEffect(() => {
    let active = true
    const params = JSON.parse(filtersKey)
    api.get('/complaints', { params })
      .then((response) => {
        if (!active) return
        setResult({
          key: requestKey,
          complaints: response.complaints || [],
          pagination: response.pagination || { page: 1, limit: 8, total: 0 },
          loading: false,
          error: '',
        })
      })
      .catch((requestError) => {
        if (active) {
          setResult({
            key: requestKey,
            complaints: [],
            pagination: { page: 1, limit: 8, total: 0 },
            loading: false,
            error: requestError.message,
          })
        }
      })
    return () => {
      active = false
    }
  }, [filtersKey, requestKey])

  return { complaints, pagination, loading, error, refresh }
}