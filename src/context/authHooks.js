import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

export function normalizeRole(role) {
  return typeof role === 'string' ? role.toUpperCase() : ''
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
