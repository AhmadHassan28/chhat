// Hash navigation, no router library (CLAUDE.md §6).
// First visit → #landing; returning visitors → #today.
import { useEffect, useState } from 'react'
import { readPref, writePref } from './prefs.js'

export const ROUTES = ['landing', 'today', 'week', 'pakistan', 'science', 'khel']

export function routeFromHash(hash, isReturning) {
  const name = String(hash || '').replace(/^#\/?/, '')
  if (ROUTES.includes(name)) return name
  return isReturning ? 'today' : 'landing'
}

export function useHashRoute() {
  const [route, setRoute] = useState(() => routeFromHash(window.location.hash, readPref('visited', false)))

  useEffect(() => {
    writePref('visited', true)
    if (window.location.hash !== `#${route}`) {
      history.replaceState(null, '', `#${route}`)
    }
    const onHash = () => {
      setRoute(routeFromHash(window.location.hash, true))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return route
}
