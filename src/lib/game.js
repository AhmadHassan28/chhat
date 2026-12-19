// "Kapre bachao" — the rooftop game. Pure logic only (rendering lives in
// src/game/). The point of the game is the point of the app: the SAME
// drying engine (hourlyDryingRate, FAO-56 ET0 style) decides how fast the
// clothes dry, and a rain alert comes an hour before the rain, exactly like
// the alert on the Today card.
//
// Each level is one synthetic day built as Open-Meteo-shaped hour rows
// (temp, rh, wind, radiation, vpd, rain…), so the engine treats it like a
// real forecast. Time is in decimal hours (9.5 = 9:30). A row stamped
// HH:00 covers the hour before it, same as the real data (§5.1 Timing).
import { FABRICS, hourlyDryingRate, dayLaundryReport } from './drying.js'

export const GAME_DATE = '2026-12-20'
export const SEC_PER_HOUR = 6 // one game hour = 6 real seconds
export const ALERT_LEAD_H = 1.5 // the alert shows 1½ game hours (9 s) before rain: time to bring 3 things in
export const SOAK_PER_H = 4 // in rain a garment is fully wet in ~15 game minutes
export const DRY_EPS = 0.02 // ≤ 2 % water left counts as dry
export const SLOTS = 3
export const EVENING_LEAD_H = 1 // "din khatam ho raha hai" reminder before the end

export const ITEMS = [
  { id: 'kurta', fabric: 'halke' },
  { id: 'tauliya', fabric: 'mota' },
  { id: 'jeans', fabric: 'jeans' },
]

// Four days, easy → hard. Weather knobs are plain numbers on purpose.
export const LEVELS = [
  { id: 'saaf', city: 'Lahore', emoji: '☀️', start: 8, end: 17, tMin: 9, tMax: 21, rhMin: 42, rhMax: 78, wind: 9 },
  { id: 'baarish', city: 'Islamabad', emoji: '🌧️', start: 8, end: 17, tMin: 10, tMax: 22, rhMin: 34, rhMax: 72, wind: 12, rain: [[12, 13]] },
  { id: 'dhund', city: 'Lahore', emoji: '🌫️', start: 8, end: 17, tMin: 9, tMax: 23, rhMin: 34, rhMax: 82, wind: 10, fog: [8, 10], rain: [[14, 15]] },
  { id: 'toofan', city: 'Karachi', emoji: '🌬️', start: 8, end: 17, tMin: 17, tMax: 29, rhMin: 32, rhMax: 66, wind: 22, rain: [[10, 11], [14, 15]] },
]

export const levelById = (id) => LEVELS.find((l) => l.id === id) ?? LEVELS[0]

// ── Weather ───────────────────────────────────────────────────────────

const SUNRISE = 7.1
const SUNSET = 17.3
const pad = (n) => String(n).padStart(2, '0')
const inSpan = (x, [a, b]) => x >= a && x < b

// Saturation vapour pressure (kPa), Tetens.
const es = (T) => 0.6108 * Math.exp((17.27 * T) / (T + 237.3))

/** 24 hourly rows for a level's day, shaped like api.js Forecast.hours. */
export function levelHours(level) {
  const rows = []
  for (let h = 1; h <= 24; h++) {
    const mid = h - 0.5 // the row covers [h-1, h)
    const day = mid > SUNRISE && mid < SUNSET
    const sunArc = day ? Math.sin((Math.PI * (mid - SUNRISE)) / (SUNSET - SUNRISE)) : 0
    const warm = Math.max(0, Math.sin((Math.PI * (mid - 6)) / 16)) // peaks ~14:00
    let temp = level.tMin + (level.tMax - level.tMin) * warm
    let rh = level.rhMax - (level.rhMax - level.rhMin) * warm
    let wind = level.wind
    let radiation = 470 * sunArc
    let cloud = 10
    let rainProb = 5
    let rain = 0
    const foggy = level.fog && inSpan(mid, level.fog)
    if (foggy) {
      rh = 94
      wind = 2
      radiation *= 0.2
      cloud = 100
    }
    const rainy = (level.rain ?? []).some((s) => inSpan(mid, s))
    if (rainy) {
      rh = 92
      radiation *= 0.15
      cloud = 100
      rainProb = 85
      rain = 1.4
      temp -= 2
    } else if ((level.rain ?? []).some(([a]) => mid < a && a - mid <= 1.5)) {
      cloud = 70 // clouds build up before the rain
      radiation *= 0.55
    }
    const vpd = Math.max(0, es(temp) * (1 - rh / 100))
    rows.push({
      time: `${GAME_DATE}T${pad(h % 24)}:00`,
      temp: +temp.toFixed(1),
      rh: Math.round(rh),
      wind,
      gust: Math.round(wind * 1.7),
      rainProb,
      rain,
      cloud,
      radiation: Math.round(radiation),
      vpd: +vpd.toFixed(2),
      isDay: day ? 1 : 0,
    })
  }
  // The 24:00 row is stamped 00:00 of the same date string above; give it
  // the next day so times stay increasing for the engine.
  rows[23].time = '2026-12-21T00:00'
  return rows
}

/** Row that covers decimal hour t. */
export const rowAt = (hours, t) => hours[Math.min(23, Math.max(0, Math.floor(t)))]

export const isRainingAt = (hours, t) => {
  const r = rowAt(hours, t)
  return r.rainProb >= 50 || r.rain > 0.1
}

/** Rain spells as [start, end) decimal hours. */
export function rainSpells(hours) {
  const out = []
  for (let h = 0; h < 24; h++) {
    const r = hours[h]
    if (!(r.rainProb >= 50 || r.rain > 0.1)) continue
    const last = out[out.length - 1]
    if (last && last[1] === h) last[1] = h + 1
    else out.push([h, h + 1])
  }
  return out
}

/** The alert to show at time t: rain now, rain within `lead` hours, or null. */
export function rainAlert(hours, t, lead = ALERT_LEAD_H) {
  for (const [a, b] of rainSpells(hours)) {
    if (t >= a && t < b) return { now: true, start: a, end: b, inHours: 0 }
    if (a > t && a - t <= lead) return { now: false, start: a, end: b, inHours: a - t }
  }
  return null
}

/** Drying rate as "fraction of this garment's water per game hour". */
export function dryFractionPerHour(hours, t, fabric) {
  return hourlyDryingRate(rowAt(hours, t)).rate / FABRICS[fabric]
}

/** What the real app would advise for this day (daalo / utaaro). */
export function appAdvice(level, hours = levelHours(level)) {
  const r = dayLaundryReport(hours, GAME_DATE, {}, { date: GAME_DATE, sunrise: `${GAME_DATE}T07:06`, sunset: `${GAME_DATE}T17:18` })
  return { score: r.score, start: r.bestWindow?.start ?? null, bringInBy: r.bringInBy ?? null, rain: rainSpells(hours) }
}

// ── Game state ────────────────────────────────────────────────────────

export function newGame(level) {
  return {
    level: level.id,
    t: level.start,
    end: level.end,
    items: ITEMS.map((it) => ({ ...it, at: 'basket', wet: 1, slot: null, soaked: 0, inRain: false, dryAt: null })),
    over: false,
  }
}

const isDry = (it) => it.wet <= DRY_EPS

export function freeSlot(state) {
  const used = new Set(state.items.filter((i) => i.at === 'line').map((i) => i.slot))
  for (let s = 0; s < SLOTS; s++) if (!used.has(s)) return s
  return null
}

/** Put a garment from the basket on the line (no-op if dry or no room). */
export function hang(state, id) {
  const it = state.items.find((i) => i.id === id)
  if (!it || it.at !== 'basket' || isDry(it) || state.over) return state
  const slot = freeSlot(state)
  if (slot === null) return state
  return { ...state, items: state.items.map((i) => (i.id === id ? { ...i, at: 'line', slot } : i)) }
}

/** Bring a garment in from the line. Allowed even right after the day
 *  ends, so a bring-in that was already under way still counts. */
export function takeIn(state, id) {
  const it = state.items.find((i) => i.id === id)
  if (!it || it.at !== 'line') return state
  const next = { ...state, items: state.items.map((i) => (i.id === id ? { ...i, at: 'basket', slot: null, inRain: false } : i)) }
  return finishIfDone(next)
}

function finishIfDone(state) {
  const allIn = state.items.every((i) => i.at === 'basket' && isDry(i))
  return allIn ? { ...state, over: true } : state
}

/** Advance the day by dt game-hours. */
export function step(state, hours, dt) {
  if (state.over) return state
  const t = state.t
  const raining = isRainingAt(hours, t)
  const items = state.items.map((it) => {
    if (it.at !== 'line') return it
    if (raining) {
      const soaked = it.inRain ? it.soaked : it.soaked + 1
      return { ...it, wet: Math.min(1, it.wet + SOAK_PER_H * dt), inRain: true, soaked, dryAt: null }
    }
    const wet = Math.max(0, it.wet - dryFractionPerHour(hours, t, it.fabric) * dt)
    const dryAt = it.dryAt ?? (wet <= DRY_EPS ? t + dt : null)
    return { ...it, wet, inRain: false, dryAt }
  })
  const nt = t + dt
  return { ...state, t: nt, items, over: nt >= state.end }
}

/** Score: one star per garment that is dry AND brought in. */
export function result(state) {
  const items = state.items.map((i) => ({
    id: i.id,
    outcome: i.at === 'basket' && isDry(i) ? 'dry' : i.at === 'line' && isDry(i) ? 'left' : 'wet',
    soaked: i.soaked,
  }))
  const stars = items.filter((i) => i.outcome === 'dry').length
  const soaked = items.reduce((n, i) => n + i.soaked, 0)
  return { stars, soaked, items, perfect: stars === ITEMS.length && soaked === 0 }
}
