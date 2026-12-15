import { useCallback, useEffect, useMemo, useState } from 'react'
import { NavigationContext, useNavigation } from './navigationHooks'

function currentLocation() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`
}

export function NavigationProvider({ children }) {
  const [location, setLocation] = useState(currentLocation)

  useEffect(() => {
    const handlePopState = () => setLocation(currentLocation())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = useCallback((to, { replace = false } = {}) => {
    if (replace) window.history.replaceState({}, '', to)
    else window.history.pushState({}, '', to)
    setLocation(currentLocation())
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const value = useMemo(() => ({ location, navigate }), [location, navigate])
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>
}

export function Link({ to, children, className, onClick, ...props }) {
  const { navigate } = useNavigation()
  return (
    <a
      href={to}
      className={className}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) return
        event.preventDefault()
        navigate(to)
      }}
      {...props}
    >
      {children}
    </a>
  )
}
