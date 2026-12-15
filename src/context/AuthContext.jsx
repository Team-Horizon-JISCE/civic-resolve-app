import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../api/axios'
import { AuthContext } from './authHooks'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')

  const reloadUser = useCallback(async () => {
    setLoading(true)
    setSessionError('')
    try {
      const response = await api.get('/auth/me')
      setUser(response.user)
    } catch (error) {
      if (error.status === 401) {
        setUser(null)
      } else {
        setSessionError(error.message)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const expireSession = () => {
      if (!active) return
      setUser(null)
      setSessionError('')
    }
    window.addEventListener('civic:auth-expired', expireSession)
    api.get('/auth/me')
      .then((response) => {
        if (active) setUser(response.user)
      })
      .catch((error) => {
        if (!active) return
        if (error.status === 401) {
          setUser(null)
        } else {
          setSessionError(error.message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      window.removeEventListener('civic:auth-expired', expireSession)
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const response = await api.post('/auth/login', credentials)
    setSessionError('')
    setUser(response.user)
    return response.user
  }, [])

  const logout = useCallback(async () => {
    await api.post('/auth/logout', {})
    setUser(null)
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    sessionError,
    login,
    logout,
    reloadUser,
  }), [user, loading, sessionError, login, logout, reloadUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}