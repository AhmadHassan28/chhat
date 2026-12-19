// App data state: chosen location, forecast, air quality, loading + demo flags.
// Network policy: one forecast + one air-quality call per location, both
// cached 30 min, so a normal visit stays within the ≤ 3 calls budget.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { demoAir, demoForecast, getAirQuality, getForecast } from '../lib/api.js'
import { DEFAULT_CITY, isValidLocation, locationFromCoords } from '../lib/location.js'
import { readPref, writePref } from '../lib/prefs.js'

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const saved = readPref('location')
  const [location, setLocationState] = useState(isValidLocation(saved) ? saved : DEFAULT_CITY)
  const [hasChosen, setHasChosen] = useState(isValidLocation(saved))
  const [forceDemo, setForceDemo] = useState(false)
  const [forecast, setForecast] = useState(null)
  const [air, setAir] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready
  const [geoStatus, setGeoStatus] = useState('idle') // idle | asking | denied | unavailable
  const requestId = useRef(0)

  const load = useCallback(
    async ({ force = false } = {}) => {
      const id = ++requestId.current
      setStatus('loading')
      if (forceDemo) {
        setForecast(demoForecast())
        setAir(demoAir())
        setStatus('ready')
        return
      }
      const onError = (e) => import.meta.env.DEV && console.warn('[chhat] falling back:', e.message)
      const [f, a] = await Promise.all([
        getForecast(location, { force, onError }),
        getAirQuality(location, { force, onError }),
      ])
      if (id !== requestId.current) return // a newer request won
      setForecast(f)
      setAir(a)
      setStatus('ready')
      if (import.meta.env.DEV) console.info('[chhat] forecast', f, 'air', a)
    },
    [location, forceDemo],
  )

  useEffect(() => {
    load()
  }, [load])

  const setLocation = useCallback((loc) => {
    if (!isValidLocation(loc)) return
    const clean = { name: loc.name, lat: loc.lat, lon: loc.lon, ...(loc.source && { source: loc.source }) }
    writePref('location', clean)
    setLocationState(clean)
    setHasChosen(true)
    setForceDemo(false)
  }, [])

  const locateMe = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGeoStatus('unavailable')
      return
    }
    setGeoStatus('asking')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus('idle')
        setLocation(locationFromCoords(pos.coords.latitude, pos.coords.longitude))
      },
      (err) => setGeoStatus(err.code === 1 ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 30 * 60 * 1000 },
    )
  }, [setLocation])

  const startDemo = useCallback(() => setForceDemo(true), [])

  const value = useMemo(
    () => ({
      location, hasChosen, forecast, air, status, geoStatus, forceDemo,
      isDemo: Boolean(forecast?.isDemo),
      isStale: Boolean(forecast?.isStale),
      setLocation, locateMe, startDemo,
      refresh: () => load({ force: true }),
    }),
    [location, hasChosen, forecast, air, status, geoStatus, forceDemo, setLocation, locateMe, startDemo, load],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside <DataProvider>')
  return ctx
}
