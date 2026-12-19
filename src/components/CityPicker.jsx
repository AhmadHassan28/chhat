import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { CITIES } from '../lib/location.js'
import { searchPlaces } from '../lib/api.js'
import { useData } from '../state/DataContext.jsx'

// First-visit nudge: compact, one line where possible.
export function CityPrompt({ onOpen }) {
  const { t } = useI18n()
  const { hasChosen } = useData()
  if (hasChosen) return null
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl py-1 pr-1 pl-4 text-sm text-ink ring-1 ring-ink/10">
      <p className="font-semibold text-ink-soft">{t('city.prompt')}</p>
      <button
        type="button"
        onClick={onOpen}
        className="tap shrink-0 rounded-full bg-ink px-4 font-extrabold text-paper transition-transform active:translate-y-px"
      >
        {t('city.promptCta')}
      </button>
    </div>
  )
}

// City picker: a location chip that opens a bottom sheet with
// "Meri location", Open-Meteo search (Pakistan first) and 20 quick chips.
export default function CityPicker({ open, setOpen }) {
  const { t } = useI18n()
  const { location, forecast } = useData()
  const name = forecast?.isDemo ? 'Lahore' : location.name

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="tap inline-flex items-center gap-2 rounded-full bg-paper py-1.5 pr-4 pl-1.5 font-bold shadow-[var(--shadow-card)] ring-1 ring-ink/10 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)] active:scale-[0.97]"
      >
        <span className="grid size-8 place-items-center rounded-full bg-neel text-paper" aria-hidden="true">
          <PinIcon />
        </span>
        <span className="max-w-[14ch] truncate">{name}</span>
        <span className="sr-only">— {t('city.change')}</span>
        <ChevronIcon />
      </button>

      {open && <CitySheet onClose={() => setOpen(false)} />}
    </>
  )
}

function CitySheet({ onClose }) {
  const { t } = useI18n()
  const { location, setLocation, locateMe, geoStatus } = useData()
  const dialogRef = useRef(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null) // null = not searched
  const [searching, setSearching] = useState(false)
  const queryId = useRef(0)

  useEffect(() => {
    const d = dialogRef.current
    if (d && !d.open) d.showModal()
    const onCancel = (e) => {
      e.preventDefault()
      onClose()
    }
    d?.addEventListener('cancel', onCancel)
    return () => d?.removeEventListener('cancel', onCancel)
  }, [onClose])

  // Debounced search; stale answers are ignored.
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResults(null)
      setSearching(false)
      return
    }
    const id = ++queryId.current
    setSearching(true)
    const timer = setTimeout(async () => {
      const r = await searchPlaces(q)
      if (id !== queryId.current) return
      setResults(r)
      setSearching(false)
    }, 350)
    return () => clearTimeout(timer)
  }, [query])

  // Close after a successful GPS fix changes the location.
  const startLoc = useRef(location)
  useEffect(() => {
    if (location !== startLoc.current) onClose()
  }, [location, onClose])

  const choose = (place) => {
    setLocation(place)
    onClose()
  }

  const geoMsg =
    geoStatus === 'denied' ? t('city.denied') : geoStatus === 'unavailable' ? t('city.unavailable') : null

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="city-title"
      onClick={(e) => e.target === dialogRef.current && onClose()}
      className="sheet m-0 mt-auto max-h-[88dvh] w-full max-w-none bg-transparent p-0 backdrop:bg-ink/45 sm:mx-auto sm:max-w-md"
    >
      <div className="rounded-t-[28px] bg-paper px-5 pt-3 pb-[max(env(safe-area-inset-bottom),20px)] shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink/15" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <h2 id="city-title" className="text-xl font-extrabold">{t('city.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            className="tap -mr-2 grid place-items-center rounded-full text-ink-soft hover:text-ink"
            aria-label={t('city.close')}
          >
            <CloseIcon />
          </button>
        </div>

        <button
          type="button"
          onClick={locateMe}
          disabled={geoStatus === 'asking'}
          className="btn btn-primary mt-4 w-full disabled:opacity-70"
        >
          <PinIcon />
          {geoStatus === 'asking' ? t('city.locating') : t('city.myLocation')}
        </button>
        {geoMsg && (
          <p role="alert" className="mt-2 text-sm font-semibold text-mirch-ink">{geoMsg}</p>
        )}

        <label htmlFor="city-search" className="mt-5 block text-sm font-bold">{t('city.search')}</label>
        <div className="relative mt-1.5">
          <input
            id="city-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('city.searchPlaceholder')}
            autoComplete="off"
            enterKeyHint="search"
            className="h-12 w-full rounded-2xl bg-cream px-4 text-base font-semibold ring-1 ring-ink/15 outline-none placeholder:text-ink-soft/70 focus:ring-2 focus:ring-neel"
          />
        </div>
        <div aria-live="polite" className="mt-2 min-h-5 text-sm">
          {searching && <p className="text-ink-soft">{t('city.searching')}</p>}
          {!searching && results?.length === 0 && <p className="text-ink-soft">{t('city.noResults')}</p>}
          {!searching && results?.length > 0 && (
            <ul className="divide-y divide-ink/10 overflow-hidden rounded-2xl ring-1 ring-ink/10">
              {results.map((r) => (
                <li key={`${r.lat},${r.lon}`}>
                  <button
                    type="button"
                    onClick={() => choose({ name: r.name, lat: r.lat, lon: r.lon, source: 'search' })}
                    className="tap flex w-full items-center justify-between gap-3 bg-paper px-4 py-2.5 text-left transition-colors hover:bg-cream"
                  >
                    <span className="font-bold">{r.name}</span>
                    <span className="truncate text-xs text-ink-soft">
                      {[r.admin1, r.countryCode === 'PK' ? '' : r.country].filter(Boolean).join(', ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="mt-4 text-sm font-bold">{t('city.popular')}</p>
        <ul className="mt-2 flex max-h-[30dvh] flex-wrap gap-2 overflow-y-auto pb-1">
          {CITIES.map((c) => {
            const active = c.name === location.name
            return (
              <li key={c.name}>
                <button
                  type="button"
                  onClick={() => choose(c)}
                  aria-pressed={active}
                  className={`tap rounded-full px-4 text-sm font-bold transition-colors duration-[var(--dur-ui)] ${
                    active ? 'bg-ink text-paper' : 'bg-neel-soft text-ink hover:bg-sky'
                  }`}
                >
                  {c.name}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </dialog>
  )
}

const ip = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
function PinIcon() {
  return (
    <svg {...ip}>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  )
}
function ChevronIcon() {
  return (
    <svg {...ip} width={16} height={16}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}
function CloseIcon() {
  return (
    <svg {...ip} width={22} height={22}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}
